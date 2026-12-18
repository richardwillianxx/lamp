import { createTheme, type MantineColorsTuple } from "@mantine/core";

// Identidade "Chama": âmbar (a luz) sobre azul-marinho (a noite).
const amber: MantineColorsTuple = ["#fff8e1", "#ffefc0", "#ffe08a", "#ffd054", "#ffc229", "#f7b10f", "#e89c00", "#b97f00", "#926400", "#6b4900"];
const navy: MantineColorsTuple = ["#CBD1E1", "#A9B1C7", "#8790AB", "#5F6884", "#3B4463", "#27304F", "#1A2342", "#121A36", "#0D142C", "#080E22"];

export const theme = createTheme({
  primaryColor: "amber",
  primaryShade: { light: 6, dark: 5 },
  autoContrast: true,
  colors: { amber, navy, dark: navy },
  fontFamily: "Manrope, system-ui, sans-serif",
  headings: { fontFamily: "Manrope, system-ui, sans-serif", fontWeight: "800" },
  defaultRadius: "lg",
  cursorType: "pointer",
  components: {
    Button: { defaultProps: { radius: "xl", fw: 700 } },
    Paper: { defaultProps: { radius: "lg" } },
    Card: { defaultProps: { radius: "lg" } },
    Modal: { defaultProps: { radius: "xl", centered: true, overlayProps: { backgroundOpacity: 0.45, blur: 4 } } },
    Drawer: { defaultProps: { overlayProps: { backgroundOpacity: 0.45, blur: 4 } } },
    TextInput: { defaultProps: { radius: "md", size: "md" } },
    SegmentedControl: { defaultProps: { radius: "xl" } },
  },
});
