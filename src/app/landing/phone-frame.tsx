import type { ReactNode } from "react";
import { BellIcon, HexLogo } from "./icons";
import s from "./landing.module.css";

type PhoneFrameProps = {
  label: string;
  subtitle?: string;
  children: ReactNode;
  overlay?: ReactNode;
  demoMessage: string | null;
};

// Marco de teléfono con barra de estado y topbar mínimo de la app. Ilustración con datos de ejemplo.
export function PhoneFrame({ label, subtitle, children, overlay, demoMessage }: PhoneFrameProps) {
  return (
    <div className={s.phone} role="group" aria-label={label}>
      <div className={s.screen}>
        <div className={s.statusBar} aria-hidden="true">
          <span>9:41</span>
          <i>●●● ▮</i>
        </div>
        <div className={s.topbar} aria-hidden="true">
          <span className={s.bars}><i /><i /><i /></span>
          <span className={s.logo}>
            <HexLogo size={20} />
            <span>
              <b>Organizatech</b>
              {subtitle ? <small>{subtitle}</small> : null}
            </span>
          </span>
          <span className={s.bell}>
            <BellIcon />
            <em>2</em>
          </span>
        </div>
        <div className={s.body}>{children}</div>
        {overlay}
        <div className={`${s.demo} ${demoMessage ? s.demoOn : ""}`} role="status">
          {demoMessage ?? ""}
        </div>
      </div>
    </div>
  );
}
