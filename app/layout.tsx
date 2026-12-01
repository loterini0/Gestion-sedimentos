import type { Metadata } from 'next';
import './j2.css';
export const metadata: Metadata = {title: 'HERMES 64400 | Gestión de sedimentos en represas de Colombia',description: 'Proyecto de investigación de la Universidad Nacional de Colombia, Sede Manizales. Diseño funcional y datos geoespaciales de Amaní, entrega J2.'};
export default function RootLayout({children}: {children: React.ReactNode}) {return <html lang="es"><body>{children}</body></html>}
