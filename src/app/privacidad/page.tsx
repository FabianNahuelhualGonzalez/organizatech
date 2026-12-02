import type { Metadata, Viewport } from "next";
import { Fill, LegalBox, LegalPage, LegalTable } from "../landing/legal-page";

export const metadata: Metadata = {
  title: "Política de privacidad · Organizatech",
};

export const viewport: Viewport = {
  viewportFit: "cover",
};

const toc = [
  { id: "responsable", label: "Quién es responsable de tus datos" },
  { id: "datos", label: "Qué datos tratamos" },
  { id: "sensibles", label: "Datos sensibles de salud" },
  { id: "finalidades", label: "Para qué usamos tus datos" },
  { id: "base", label: "Fundamento para tratarlos" },
  { id: "compartir", label: "Con quién compartimos tus datos" },
  { id: "conservacion", label: "Cuánto tiempo los guardamos" },
  { id: "derechos", label: "Tus derechos" },
  { id: "seguridad", label: "Cómo protegemos tus datos" },
  { id: "menores", label: "Menores de edad" },
  { id: "cambios", label: "Cambios a esta política" },
] as const;

export default function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidad" toc={toc}>
      <p>
        En Organizatech tus datos son tuyos. Esta política explica qué datos tratamos, para qué, con quién los
        compartimos y cómo puedes ejercer tus derechos, conforme a la Ley N.º 19.628 sobre protección de la vida
        privada y sus modificaciones, incluida la Ley N.º 21.719.
      </p>

      <h2 id="responsable">1. Quién es responsable de tus datos</h2>
      <p>
        El responsable del tratamiento de tus datos personales es <Fill>[nombre o razón social]</Fill>, RUT{" "}
        <Fill>[RUT]</Fill>, con domicilio en <Fill>[domicilio]</Fill>, Chile (en adelante, “Organizatech”).
      </p>
      <p>
        Para cualquier consulta sobre tus datos o para ejercer tus derechos, escríbenos a{" "}
        <Fill>[correo de privacidad]</Fill>.
      </p>

      <h2 id="datos">2. Qué datos tratamos</h2>
      <LegalTable
        head={["Tipo", "Ejemplos"]}
        rows={[
          ["Cuenta y perfil", "Nombre, correo electrónico, foto de perfil y los datos que agregues en tu perfil, como teléfono o fecha de nacimiento."],
          ["Entrenamiento", "Ciclos, rutinas, ejercicios, series, repeticiones, cargas, sesiones registradas, comentarios y recordatorios de calendario."],
          ["Fotos de progreso", "Fotografías que subes en la sección Fotos. Son privadas: sólo tú las ves salvo que decidas enviarlas a tu coach."],
          ["Documentos", "Archivos que subes, como exámenes o informes médicos. Sólo tú los ves hasta que decides compartirlos."],
          ["Evaluaciones", "Respuestas a los formularios que te envía tu coach."],
          ["Relación coach–alumno", "Vínculo, código de vinculación, monto y frecuencia de la asesoría, períodos y estado de pago registrados por el coach."],
          ["Datos técnicos", "Información necesaria para mantener tu sesión iniciada y proteger el servicio."],
        ]}
      />

      <h2 id="sensibles">3. Datos sensibles de salud</h2>
      <p>
        Algunas evaluaciones pueden preguntar por salud, lesiones, medicación o alimentación, y algunos documentos pueden
        contener información médica. Estos son <b>datos sensibles</b>.
      </p>
      <ul>
        <li>
          Sólo los tratamos con tu <b>consentimiento expreso</b>: antes de responder una evaluación de este tipo debes
          aceptarlo, y tu coach ve que lo confirmaste.
        </li>
        <li>Los usamos únicamente para que tu coach vinculado pueda ajustar tu plan.</li>
        <li>Puedes retirar tu consentimiento en cualquier momento escribiéndonos o dejando de compartir el documento.</li>
      </ul>

      <h2 id="finalidades">4. Para qué usamos tus datos</h2>
      <ul>
        <li>Crear y administrar tu cuenta.</li>
        <li>Guardar y mostrarte tu planificación, tus registros y tu progreso.</li>
        <li>Permitir el seguimiento entre coach y alumno cuando ambos aceptan el vínculo.</li>
        <li>Enviarte correos del servicio: invitaciones, confirmaciones de vínculo, evaluaciones y recordatorios.</li>
        <li>Mantener la seguridad del servicio y prevenir usos indebidos.</li>
        <li>Cumplir obligaciones legales.</li>
      </ul>
      <p>No vendemos tus datos ni los usamos para publicidad de terceros.</p>

      <h2 id="base">5. Fundamento para tratarlos</h2>
      <ul>
        <li><b>Ejecución del servicio</b> que aceptaste al crear tu cuenta.</li>
        <li><b>Consentimiento</b>, en especial para datos sensibles y para compartir información con tu coach.</li>
        <li><b>Cumplimiento de obligaciones legales</b>.</li>
      </ul>

      <h2 id="compartir">6. Con quién compartimos tus datos</h2>
      <h3>Tu coach vinculado</h3>
      <p>
        Sólo si aceptas el vínculo. Ve tu entrenamiento y las respuestas a las evaluaciones que te envía; tus fotos y
        documentos sólo cuando tú decides enviárselos.
      </p>
      <h3>Proveedores que nos prestan servicios</h3>
      <p>Usamos proveedores que tratan datos por cuenta nuestra y bajo nuestras instrucciones:</p>
      <ul>
        <li>Base de datos, autenticación y almacenamiento de archivos: Supabase.</li>
        <li>Alojamiento del sitio: <Fill>[proveedor de hosting]</Fill>.</li>
        <li>Envío de correos: <Fill>[proveedor de correo: Resend / Brevo]</Fill>.</li>
      </ul>
      <h3>Transferencias internacionales</h3>
      <p>
        Algunos de estos proveedores almacenan datos fuera de Chile, en <Fill>[país o región de los servidores]</Fill>.
        En esos casos exigimos medidas de protección adecuadas.
      </p>
      <h3>Autoridades</h3>
      <p>Cuando la ley lo exija.</p>

      <h2 id="conservacion">7. Cuánto tiempo los guardamos</h2>
      <p>
        Mientras tu cuenta esté activa. Si la eliminas, borramos o anonimizamos tus datos en un plazo de{" "}
        <Fill>[plazo, ej. 30 días]</Fill>, salvo los que debamos conservar por obligación legal.
      </p>

      <h2 id="derechos">8. Tus derechos</h2>
      <p>Puedes ejercer en cualquier momento tus derechos de:</p>
      <ul>
        <li><b>Acceso</b>: saber qué datos tenemos sobre ti.</li>
        <li><b>Rectificación</b>: corregir datos inexactos.</li>
        <li><b>Supresión</b>: pedir que los eliminemos.</li>
        <li><b>Oposición</b>: oponerte a ciertos tratamientos.</li>
        <li><b>Portabilidad</b>: recibir tus datos en un formato estructurado.</li>
        <li><b>Bloqueo</b>: suspender temporalmente su tratamiento.</li>
      </ul>
      <LegalBox>
        <p>
          <b>Cómo ejercerlos:</b> escribe a <Fill>[correo de privacidad]</Fill> desde el correo de tu cuenta, indicando
          qué derecho quieres ejercer. Responderemos dentro de los plazos que establece la ley.
        </p>
      </LegalBox>
      <p>Si consideras que no atendimos tu solicitud, puedes reclamar ante la Agencia de Protección de Datos Personales.</p>

      <h2 id="seguridad">9. Cómo protegemos tus datos</h2>
      <ul>
        <li>Las comunicaciones viajan cifradas (HTTPS).</li>
        <li>Cada cuenta sólo puede acceder a sus propios datos y a lo que otra persona decidió compartirle.</li>
        <li>Las fotos y documentos se entregan mediante enlaces temporales.</li>
        <li>Si ocurre un incidente que afecte tus datos, te avisaremos y lo informaremos a la autoridad cuando la ley lo exija.</li>
      </ul>

      <h2 id="menores">10. Menores de edad</h2>
      <p>
        Organizatech está dirigido a personas mayores de <Fill>[edad mínima, ej. 18]</Fill> años.{" "}
        <Fill>[Definir si se permiten menores con autorización de sus padres o representantes.]</Fill>
      </p>

      <h2 id="cambios">11. Cambios a esta política</h2>
      <p>
        Si hacemos cambios importantes te avisaremos por correo o dentro de la app antes de que se apliquen. La fecha de
        la última actualización aparece al inicio.
      </p>
    </LegalPage>
  );
}
