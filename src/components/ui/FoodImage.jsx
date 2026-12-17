import { useState } from "react";
import { Utensils } from "lucide-react";
import { useT } from "../../lib/i18n.jsx";
import styles from "./FoodImage.module.css";

// Foto de comida con relación de aspecto fija, carga diferida y hueco con icono
// si no hay foto o falla al cargar. `alt` vacío = decorativa. La foto aparece
// con un fundido al terminar de cargar. `ref` apunta al marco (p. ej. para que
// la foto de una comida recién guardada vuele hasta aquí).
export default function FoodImage({ ref, src, alt = "", ratio = "4 / 3", size, rounded = "lg", icon, className = "" }) {
  const t = useT();
  const [fallo, setFallo] = useState(false);
  const [cargada, setCargada] = useState(false);
  const estilo = size ? { width: size, height: size } : { aspectRatio: ratio };
  const hay = src && !fallo;
  return (
    <div ref={ref} className={[styles.frame, styles[`r-${rounded}`], className].filter(Boolean).join(" ")} style={estilo}>
      {hay
        ? <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFallo(true)} onLoad={() => setCargada(true)}
            ref={(el) => { if (el?.complete && el.naturalWidth && !cargada) setCargada(true); }}
            className={[styles.img, cargada && styles.cargada].filter(Boolean).join(" ")} />
        : <span className={styles.empty} role={alt ? "img" : undefined} aria-label={alt ? t("comun.sin_imagen") : undefined}>
            {icon || <Utensils aria-hidden="true" />}
          </span>}
    </div>
  );
}
