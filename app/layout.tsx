import type { Metadata } from 'next';
import './j2.css';
export const metadata: Metadata = {title: 'Gestión de sedimentos en embalses',description: 'Proyecto de investigación de la Universidad Nacional de Colombia, Sede Manizales. Visor geoespacial de imágenes satelitales y series temporales de Amaní.'};
export default function RootLayout({children}: {children: React.ReactNode}) {return <html lang="es"><body>{children}</body></html>}
