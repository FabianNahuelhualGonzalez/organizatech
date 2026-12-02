import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fill, LegalPage, LegalTable } from "../landing/legal-page";

export const metadata: Metadata = {
  title: "Política de cookies · Organizatech",
};

export const viewport: Viewport = {
  viewportFit: "cover",
};

const toc = [
  { id: "que-son", label: "Qué son" },
  { id: "usamos", label: "Qué usamos" },
  { id: "analitica", label: "Medición y publicidad" },
  { id: "control", label: "Cómo controlarlas" },
  { id: "contacto", label: "Contacto" },
] as const;

export default function CookiesPage() {
  return (
    <LegalPage title="Política de cookies" toc={toc}>
      <p>Esta política explica qué datos guardamos en tu navegador cuando usas Organizatech y para qué.</p>

      <h2 id="que-son">1. Qué son</h2>
      <p>
        Las cookies y tecnologías similares, como el almacenamiento local del navegador, son pequeños datos que un sitio
        guarda en tu dispositivo para recordar información entre visitas.
      </p>

      <h2 id="usamos">2. Qué usamos</h2>
      <p>
        Organizatech sólo usa tecnologías <b>estrictamente necesarias</b> para que el servicio funcione. No usamos
        cookies de publicidad, de redes sociales ni de seguimiento.
      </p>
      <LegalTable
        head={["Nombre", "Tipo", "Para qué", "Duración"]}
        rows={[
          [<>Sesión de Supabase (<Fill>[nombre de la clave]</Fill>)</>, "Necesaria · almacenamiento local", "Mantener tu sesión iniciada de forma segura.", "Hasta que cierras sesión"],
          ["Preferencias de la app", "Necesaria · almacenamiento local / de sesión", "Recordar datos temporales, como un formulario en curso o tu foto de perfil recién cargada.", "Sesión o hasta cerrar sesión"],
          ["ot-cookie-notice-v1", "Necesaria · almacenamiento local", "Recordar que ya viste este aviso.", "Hasta que borres los datos del navegador"],
        ]}
      />

      <h2 id="analitica">3. Medición y publicidad</h2>
      <p>
        Hoy no usamos herramientas de analítica ni de publicidad. Si en el futuro las incorporamos, te pediremos tu
        consentimiento antes de activarlas y podrás rechazarlas sin que eso afecte el servicio.
      </p>

      <h2 id="control">4. Cómo controlarlas</h2>
      <p>
        Puedes borrar o bloquear estas tecnologías desde la configuración de tu navegador. Si lo haces, se cerrará tu
        sesión y algunas funciones no estarán disponibles.
      </p>

      <h2 id="contacto">5. Contacto</h2>
      <p>
        Si tienes preguntas, escríbenos a <Fill>[correo de privacidad]</Fill>. Más información en nuestra{" "}
        <Link href="/privacidad">Política de privacidad</Link>.
      </p>
    </LegalPage>
  );
}
