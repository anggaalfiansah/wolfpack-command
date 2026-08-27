import { forwardRef } from 'react';
import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

export const Layout = forwardRef<HTMLDivElement, LayoutProps>(({ children }, ref) => {
  return (
    <>
      <div id="rotateOverlay" className="rotate-overlay">
        <div className="rotate-icon">📱 🔄</div>
        <h2 className="rotate-title">PLEASE ROTATE YOUR DEVICE</h2>
        <p className="rotate-text">Submarine OS requires a landscape orientation for tactical displays.</p>
      </div>
      <div className="crt-container" ref={ref}>
        {children}
        <div className="scanlines"></div>
      </div>
    </>
  );
});
