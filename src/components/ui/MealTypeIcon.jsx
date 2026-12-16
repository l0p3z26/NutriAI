import { Coffee, Utensils, Apple, Moon, CakeSlice } from "lucide-react";

// Icono de cada tipo de comida (sustituye a los emojis de la interfaz; los
// valores guardados —desayuno, comida…— no cambian).
const ICONOS = { desayuno: Coffee, comida: Utensils, merienda: Apple, cena: Moon, postre: CakeSlice };

export default function MealTypeIcon({ type, size = 20, ...rest }) {
  const Icono = ICONOS[type] || Utensils;
  return <Icono size={size} strokeWidth={1.75} aria-hidden="true" {...rest} />;
}
