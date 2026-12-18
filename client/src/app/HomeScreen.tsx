import { useCallback, useState } from "react";
import type { Activity, AgendaItem, Status, Theme, User } from "../entities/types";
import { today } from "../shared/lib/dates";
import { Lantern } from "../shared/ui/Lantern";
import { Toast } from "../shared/ui/Toast";
import { useToast } from "../shared/ui/useToast";
import { DragGhost } from "../shared/dnd/DragGhost";
import { useDragDrop, type DragItem, type DropTarget } from "../shared/dnd/useDragDrop";
import { useCalendarNav, VIEWS } from "../features/agenda/useCalendarNav";
import { useAgenda } from "../features/agenda/useAgenda";
import { DayStrip } from "../features/agenda/DayStrip";
import { DayView } from "../features/agenda/DayView";
import { WeekView } from "../features/agenda/WeekView";
import { MonthView } from "../features/agenda/MonthView";
import { LateSheet } from "../features/agenda/LateSheet";
import { ActivitySheet } from "../features/activities/ActivitySheet";
import { CopyDaySheet } from "../features/activities/CopyDaySheet";
import { activitiesApi } from "../features/activities/activitiesApi";
import { useCategories } from "../features/categories/useCategories";
import { SettingsSheet } from "../features/settings/SettingsSheet";

type Modal =
  | { type: "activity"; activity: Activity | null }
  | { type: "copy"; from: number }
  | { type: "late" }
  | { type: "settings" }
  | null;

interface Props {
  user: User;
  onTheme: (t: Theme) => void;
  onLogout: () => void;
  onLogoutEverywhere: () => void;
}

const STATUS_MSG: Record<string, string> = { done: "marcado como feito", late: "marcado como atrasado", null: "desmarcado" };

/** Tela principal: só junta as peças (navegação, agenda, arrastar, folhas). A lógica fica nos hooks. */
export function HomeScreen({ user, onTheme, onLogout, onLogoutEverywhere }: Props) {
  const nav = useCalendarNav();
  const { toast, show, hide } = useToast();
  const categories = useCategories();
  const agenda = useAgenda(nav.range, show);
  const [modal, setModal] = useState<Modal>(null);

  const findItem = (id: number, day: string) => agenda.days.find((d) => d.date === day)?.items.find((i) => i.id === id);

  const onDrop = useCallback((drag: DragItem, target: DropTarget) => {
    const item = findItem(drag.id, drag.day);
    if (!item) return;
    if (target.day === drag.day) {
      if (target.index !== null) agenda.reorder(drag.day, drag.id, target.index);
    } else {
      agenda.move(item, drag.day, target.day);
      show(`${item.title} movido`, () => agenda.move({ ...item }, target.day, drag.day));
    }
  }, [agenda.days, agenda.reorder, agenda.move, show]);
  const dnd = useDragDrop(onDrop);

  function setStatus(item: AgendaItem, status: Status, day = nav.date) {
    const prev = item.status;
    agenda.setStatus(item, day, status);
    show(`${item.title} ${STATUS_MSG[String(status)]}`, () => agenda.setStatus({ ...item, status }, day, prev));
  }

  const week = agenda.days.length === 7 ? agenda.days : [];
  const dayData = agenda.days.find((d) => d.date === nav.date);

  return (
    <div className="app">
      <div className={"shell" + (nav.view === "Semana" ? " wide" : "")}>
        <header className="hd">
          <span className="logo"><span style={{ color: "var(--text)", display: "flex" }}><Lantern size={30} /></span>lâmpada</span>
          <button className="ibtn" onClick={() => setModal({ type: "settings" })} aria-label="Configurações">⚙</button>
        </header>

        <div className="tabs" role="tablist">
          {VIEWS.map((v) => (
            <button key={v} role="tab" aria-selected={nav.view === v} className={nav.view === v ? "on" : ""} onClick={() => nav.setView(v)}>{v}</button>
          ))}
        </div>

        <div className="date">
          {nav.title}
          <span className="nav">
            {nav.date !== today() && <button className="ibtn today-btn" onClick={() => nav.setDate(today())}>Hoje</button>}
            <button className="ibtn" onClick={() => nav.step(-1)} aria-label="Anterior">‹</button>
            <button className="ibtn" onClick={() => nav.step(1)} aria-label="Próximo">›</button>
          </span>
        </div>

        {nav.view === "Dia" && <DayStrip week={week} selected={nav.date} drag={dnd.drag} onPick={nav.setDate} />}

        {agenda.late.length > 0 && (
          <button className="latebar" onClick={() => setModal({ type: "late" })}>
            <span>⏰ {agenda.late.length} {agenda.late.length === 1 ? "atividade atrasada" : "atividades atrasadas"}</span><b>ver ›</b>
          </button>
        )}

        {nav.view === "Dia" && (
          <DayView day={dayData} colorOf={categories.colorOf} dnd={dnd} onStatus={(i, s) => setStatus(i, s)}
            onOpen={(i) => setModal({ type: "activity", activity: i })} />
        )}
        {nav.view === "Semana" && (
          <WeekView days={agenda.days} colorOf={categories.colorOf} selected={nav.date} dnd={dnd}
            onPick={nav.openDay} onCopy={(w) => setModal({ type: "copy", from: w })} />
        )}
        {nav.view === "Mês" && <MonthView days={agenda.days} colorOf={categories.colorOf} selected={nav.date} dnd={dnd} onPick={nav.openDay} />}
      </div>

      <button className="fab" onClick={() => setModal({ type: "activity", activity: null })} aria-label="Nova atividade">＋</button>
      <DragGhost drag={dnd.drag} />
      <Toast toast={toast} onHide={hide} />

      {modal?.type === "activity" && (
        <ActivitySheet activity={modal.activity} date={nav.date} categories={categories.list}
          onClose={() => setModal(null)} onSaved={() => { setModal(null); agenda.reload(); }} />
      )}
      {modal?.type === "copy" && (
        <CopyDaySheet from={modal.from} onClose={() => setModal(null)} onDone={(msg) => { setModal(null); show(msg); agenda.reload(); }} />
      )}
      {modal?.type === "late" && (
        <LateSheet items={agenda.late} categories={categories.byId} onClose={() => setModal(null)}
          onDone={async (i) => { await activitiesApi.setStatus(i.id, i.day, "done"); agenda.reload(); }}
          onOpenDay={(d) => { setModal(null); nav.openDay(d); }} />
      )}
      {modal?.type === "settings" && (
        <SettingsSheet user={user} categories={categories.list} onTheme={onTheme} onLogout={onLogout} onLogoutEverywhere={onLogoutEverywhere}
          onClose={() => setModal(null)} onCategoriesChanged={() => { categories.reload(); agenda.reload(); }} />
      )}
    </div>
  );
}
