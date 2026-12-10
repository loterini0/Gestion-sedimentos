'use client';

import Link from 'next/link';
import { ArrowRight, Database, Eye, Layers3, MapPinned, ShieldCheck, Waves } from 'lucide-react';
import AccessibilityPanel from '../components/j3/AccessibilityPanel';
import AppearanceControl from '../components/j3/AppearanceControl';
import './preview-portada/preview.css';

const reservoirs = [
  { id: 'amani', name: 'Embalse Amaní', location: 'Caldas, Colombia', description: 'Consulta de productos satelitales, geometrías y evolución temporal del embalse.' },
  { id: 'betania', name: 'Embalse Betania', location: 'Huila, Colombia', description: 'Acceso al conjunto de productos geoespaciales y sus registros de procesamiento.' },
];

export default function LandingPreview() {
  return (
    <div className="landing-preview">
      <a className="lp-skip" href="#contenido">Saltar al contenido</a>
      <header className="lp-header">
        <Link href="/preview-portada" className="lp-brand" aria-label="Gestión de sedimentos, inicio">
          <span className="lp-brand-mark"><Waves size={25} aria-hidden="true" /></span>
          <span>Gestión de sedimentos<small>UNAL · Sede Manizales</small></span>
        </Link>
        <nav className="lp-nav" aria-label="Navegación principal">
          <a href="#proyecto">Proyecto</a>
          <a href="#embalses">Embalses</a>
          <a href="#acceso">Acceso</a>
        </nav>
        <div className="lp-tools"><AccessibilityPanel /><AppearanceControl /><Link className="lp-header-cta" href="/plataforma">Abrir plataforma <ArrowRight size={16} /></Link></div>
      </header>

      <main id="contenido">
        <section className="lp-hero" id="proyecto">
          <div className="lp-hero-copy">
            <span className="lp-eyebrow"><span /> PLATAFORMA DE INVESTIGACIÓN</span>
            <h1>Observación y análisis de <em>sedimentos</em> en embalses</h1>
            <p className="lp-lead">Una plataforma para consultar información geoespacial, productos de observación satelital y series temporales asociadas al seguimiento de embalses.</p>
            <div className="lp-actions">
              <Link className="lp-primary" href="/plataforma">Ingresar al visor geográfico <ArrowRight size={18} /></Link>
              <a className="lp-secondary" href="#embalses">Explorar embalses</a>
            </div>
            <div className="lp-meta"><ShieldCheck size={17} /><span>Acceso institucional controlado · Sin registro público</span></div>
          </div>
          <div className="lp-hero-visual" aria-label="Ilustración conceptual de capas geoespaciales">
            <div className="lp-map-grid" />
            <div className="lp-contour lp-contour-one" />
            <div className="lp-contour lp-contour-two" />
            <div className="lp-contour lp-contour-three" />
            <div className="lp-map-label lp-label-top"><span /> OBSERVACIÓN SATELITAL <small>Datos geoespaciales</small></div>
            <div className="lp-map-label lp-label-bottom"><MapPinned size={17} /><span>Capas y geometrías</span></div>
            <div className="lp-map-scale"><span /> <span /> <span /></div>
          </div>
        </section>

        <section className="lp-project-strip" aria-label="Enfoque de la plataforma">
          <article><span className="lp-icon"><Eye size={20} /></span><div><strong>Observación</strong><p>Imágenes y productos derivados.</p></div></article>
          <article><span className="lp-icon"><Layers3 size={20} /></span><div><strong>Información geográfica</strong><p>Capas, polígonos y referencias espaciales.</p></div></article>
          <article><span className="lp-icon"><Database size={20} /></span><div><strong>Series temporales</strong><p>Consulta de variables y procedencia.</p></div></article>
        </section>

        <section className="lp-reservoirs" id="embalses">
          <div className="lp-section-heading">
            <div><span className="lp-eyebrow">ÁREAS DE ESTUDIO</span><h2>Embalses disponibles</h2></div>
            <p>Selecciona un área de estudio para abrir el espacio de consulta.</p>
          </div>
          <div className="lp-reservoir-grid">
            {reservoirs.map((reservoir, index) => (
              <article className="lp-reservoir-card" key={reservoir.id}>
                <div className={`lp-reservoir-visual lp-reservoir-visual-${index + 1}`} aria-hidden="true"><span className="lp-reservoir-tag">ÁREA DE ESTUDIO 0{index + 1}</span><div className="lp-reservoir-lines" /><span className="lp-reservoir-pin"><MapPinned size={19} /></span></div>
                <div className="lp-reservoir-body"><span className="lp-location">{reservoir.location}</span><h3>{reservoir.name}</h3><p>{reservoir.description}</p><Link href={`/plataforma?vista=map&embalse=${reservoir.id}`}>Abrir espacio de consulta <ArrowRight size={16} /></Link></div>
              </article>
            ))}
          </div>
          <p className="lp-data-note">El catálogo está preparado para incorporar nuevas áreas de estudio; Amaní y Betania son las disponibles en esta etapa. La disponibilidad de cada variable, periodo y producto se consulta dentro de la plataforma. Los indicadores conservan su clasificación y procedencia; los productos sin calibración no se presentan como mediciones directas de concentración.</p>
        </section>

        <section className="lp-access" id="acceso">
          <div><span className="lp-eyebrow">ESPACIO DE TRABAJO</span><h2>Acceso para el equipo de investigación</h2><p>El ingreso se realiza con cuentas autorizadas. La administración de usuarios y permisos corresponde al responsable de la plataforma.</p></div>
          <Link className="lp-access-link" href="/plataforma">Acceder al espacio del equipo <ArrowRight size={18} /></Link>
        </section>
      </main>

      <footer className="lp-footer"><Link href="/preview-portada">Gestión de sedimentos · Observación de embalses · UNAL Manizales</Link><span>Plataforma de investigación</span></footer>
    </div>
  );
}
