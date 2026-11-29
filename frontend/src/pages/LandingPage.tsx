import { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { apiRequest, buildApiUrl } from '../services/api';
import PageLoader from '../components/PageLoader';
import Navbar from '../components/landing/Navbar.tsx';
import HeroSection from '../components/landing/HeroSection.tsx';
import AboutSection from '../components/landing/AboutSection.tsx';
import SeasonSection from '../components/landing/SeasonSection';
import MissionVisionSection from '../components/landing/MissionVisionSection.tsx';
import ValuesSection from '../components/landing/ValuesSection.tsx';
import MeetingsSection from '../components/landing/MeetingsSection.tsx';
import EventsSection from '../components/landing/EventsSection';
import GallerySection from '../components/landing/GallerySection.tsx';
import ResourcesSection from '../components/landing/ResourcesSection';
import TestimonialsSection from '../components/landing/TestimonialsSection';
import LocationSection from '../components/landing/LocationSection.tsx';
import SocialLinksSection from '../components/landing/SocialLinksSection.tsx';
import CTASection from '../components/landing/CTASection.tsx';
import Footer from '../components/landing/Footer.tsx';
import CookieNoticeBanner from '../components/landing/CookieNoticeBanner';
import ContactModal from '../components/landing/ContactModal';

interface LandingContent {
  _id: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  heroVerse?: string;
  heroVerseText?: string;
  heroVerseCitation?: string;
  heroImage?: string;
  aboutTitle?: string;
  aboutBody: string;
  missionTitle?: string;
  missionText: string;
  visionTitle?: string;
  visionText: string;
  valuesArray?: {
    title: string;
    description: string;
  }[];
  values?: {
    title: string;
    description: string;
  }[];
  sectionsVisible?: Partial<{
    hero: boolean;
    about: boolean;
    mission: boolean;
    values: boolean;
    meetings: boolean;
    events: boolean;
    gallery: boolean;
    resources: boolean;
    testimonials: boolean;
    location: boolean;
    social: boolean;
  }>;
  social: {
    instagram: string;
    facebook: string;
    youtube: string;
    whatsapp: string;
  };
  addressLabel: string;
  mapEmbedUrl: string;
  mapsDirectionsUrl: string;
  eventsTitle?: string;
  eventsBody?: string;
  galleryTitle?: string;
  galleryBody?: string;
  resourcesTitle?: string;
  resourcesBody?: string;
  testimonialsTitle?: string;
  testimonialsBody?: string;
  ctaTitle?: string;
  ctaBody?: string;
  ctaPrimaryLabel?: string;
  ctaSecondaryLabel?: string;
  seoTitle: string;
  seoDescription: string;
  isPublished: boolean;
}

interface LandingMeeting {
  _id: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  schedule: {
    day: string;
    time: string;
  };
  modality: 'virtual' | 'presencial' | 'híbrido';
  meetingLink?: string;
  order: number;
  isPublished: boolean;
}

interface LandingMedia {
  _id: string;
  title: string;
  description?: string;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'document';
  category: 'hero' | 'gallery' | 'testimonial' | 'event' | 'resource';
  altText: string;
  order: number;
  isPublished: boolean;
}

export interface LandingData {
  content: LandingContent;
  meetings: LandingMeeting[];
  media: {
    hero: LandingMedia[];
    gallery: LandingMedia[];
    testimonial: LandingMedia[];
    event: LandingMedia[];
    resource: LandingMedia[];
  };
}

interface LandingVisitorMetrics {
  year: number;
  uniqueVisitorsCount: number;
  visitorNumber: number | null;
}

declare global {
  interface Window {
    // Inyectado en dist/index.html por scripts/prerender-landing.mjs en build,
    // con el contenido que ya quedó "horneado" en el HTML estático. Si existe,
    // arrancamos pintados de inmediato en vez de mostrar el PageLoader.
    __LANDING_DATA__?: LandingData;
  }
}

const readInjectedLandingData = (): LandingData | null => {
  if (typeof window === 'undefined') return null;
  return window.__LANDING_DATA__ ?? null;
};

interface LandingPageProps {
  /** Datos iniciales: pasados explícitamente por entry-server.tsx durante el
   *  bake de build, o leídos de window.__LANDING_DATA__ en el navegador real
   *  cuando esa misma build ya los dejó inyectados. */
  initialData?: LandingData | null;
}

export default function LandingPage({
  initialData = readInjectedLandingData(),
}: LandingPageProps) {
  const { theme } = useTheme();
  const [landingData, setLandingData] = useState<LandingData | null>(
    initialData ?? null
  );
  const [visitorMetrics, setVisitorMetrics] =
    useState<LandingVisitorMetrics | null>(null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [showContactModal, setShowContactModal] = useState(false);

  useEffect(() => {
    fetchLandingContent();
    trackLandingVisit();
  }, []);

  // Update document title and meta tags
  useEffect(() => {
    if (landingData?.content) {
      document.title = landingData.content.seoTitle;
      const metaDescription = document.querySelector(
        'meta[name="description"]'
      );
      if (metaDescription) {
        metaDescription.setAttribute(
          'content',
          landingData.content.seoDescription
        );
      }
    }
  }, [landingData?.content]);

  const fetchLandingContent = async () => {
    // Si ya arrancamos con datos (horneados en build o inyectados en
    // window.__LANDING_DATA__), esto es solo una revalidación en segundo
    // plano: no mostramos el loader ni pisamos el contenido si falla.
    const hasExistingData = landingData !== null;

    try {
      if (!hasExistingData) setLoading(true);
      const response = await apiRequest('landing', {
        method: 'GET',
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setLandingData(data.data);
          setError(null);
        } else {
          throw new Error('Failed to fetch landing content');
        }
      } else {
        throw new Error('Failed to fetch landing content');
      }
    } catch (err) {
      console.error('Error fetching landing content:', err);
      if (hasExistingData) {
        // Ya había contenido visible (del bake) — lo conservamos en vez de
        // reemplazarlo por el fallback genérico.
        return;
      }
      setError('Error cargando contenido de la página');
      // Set default/empty data to allow rendering
      setLandingData({
        content: {
          _id: '',
          heroTitle: 'Jóvenes Adventistas Modelia Bogotá',
          heroSubtitle: 'Encendidos por Cristo',
          heroDescription:
            'Un movimiento de jóvenes apasionados por servir a Dios y transformar el mundo',
          heroVerse:
            'Que nadie te menosprecie por tu juventud, sino que sé un ejemplo para los creyentes - 1 Timoteo 4:12',
          aboutBody:
            'Somos un grupo dinámico de jóvenes comprometidos con nuestra fe y comunidad',
          missionText: 'Impactar al mundo con el mensaje del evangelio',
          visionText: 'Formar líderes espirituales que transformen la sociedad',
          valuesArray: [],
          sectionsVisible: {
            hero: true,
            about: true,
            mission: true,
            values: true,
            meetings: true,
            events: true,
            gallery: true,
            resources: true,
            testimonials: true,
            location: true,
            social: true,
          },
          social: {
            instagram: '#',
            facebook: '#',
            youtube: '#',
            whatsapp: '#',
          },
          addressLabel: 'Cra. 72C #23d-44, Bogotá',
          mapEmbedUrl: '',
          mapsDirectionsUrl: '',
          eventsTitle: 'Próximos encuentros',
          eventsBody: '',
          galleryTitle: 'Galería',
          galleryBody: '',
          resourcesTitle: 'Recursos para crecer',
          resourcesBody: '',
          testimonialsTitle: 'Testimonios',
          testimonialsBody: '',
          seoTitle:
            'Jóvenes Adventistas Modelia Bogotá | Encendidos por Cristo',
          seoDescription:
            'Un movimiento de jóvenes apasionados por servir a Dios y transformar el mundo',
          isPublished: true,
        },
        meetings: [],
        media: {
          hero: [],
          gallery: [],
          testimonial: [],
          event: [],
          resource: [],
        },
      });
    } finally {
      if (!hasExistingData) setLoading(false);
    }
  };

  const trackLandingVisit = async () => {
    try {
      const response = await fetch(buildApiUrl('landing/metrics/visit'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
        credentials: 'include',
      });

      if (!response.ok) {
        await fetchLandingVisitMetrics();
        return;
      }

      const data = await response.json();
      if (data?.success && data?.data) {
        setVisitorMetrics({
          year: data.data.year,
          uniqueVisitorsCount: data.data.uniqueVisitorsCount,
          visitorNumber: data.data.visitorNumber,
        });
      }
    } catch (err) {
      console.warn('No se pudo registrar métrica de visita:', err);
      await fetchLandingVisitMetrics();
    }
  };

  const fetchLandingVisitMetrics = async () => {
    try {
      const response = await fetch(buildApiUrl('landing/metrics/visit'), {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        return;
      }

      const data = await response.json();
      if (data?.success && data?.data) {
        setVisitorMetrics(prev => ({
          year: data.data.year,
          uniqueVisitorsCount: data.data.uniqueVisitorsCount,
          visitorNumber: prev?.visitorNumber ?? null,
        }));
      }
    } catch (err) {
      console.warn('No se pudieron obtener métricas de visita:', err);
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  if (!landingData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream dark:bg-ink-950">
        <div className="text-center">
          <p className="text-cocoa-700 dark:text-white/75 mb-4">
            {error || 'Error loading content'}
          </p>
          <button
            onClick={fetchLandingContent}
            className="btn-fire h-11 px-6"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { content, meetings, media } = landingData;
  const values = content.valuesArray || content.values || [];

  const isSectionVisible = (
    section:
      | 'hero'
      | 'about'
      | 'mission'
      | 'values'
      | 'meetings'
      | 'events'
      | 'gallery'
      | 'resources'
      | 'testimonials'
      | 'location'
      | 'social'
  ) => {
    const visibility = content.sectionsVisible?.[section];
    // Si el flag no existe en DB, mostramos la sección por defecto.
    return visibility !== false;
  };

  const heroMedia =
    media.hero[0] ||
    (content.heroImage
      ? {
          _id: 'content-hero-image',
          // Sin título propio: la portada no muestra etiqueta sobre la foto
          title: '',
          mediaUrl: content.heroImage,
          mediaType: 'image' as const,
          category: 'hero' as const,
          altText: content.heroTitle,
          order: 0,
          isPublished: true,
        }
      : undefined);

  const normalizedContent: LandingContent = {
    ...content,
    heroVerse:
      content.heroVerse ||
      [content.heroVerseText, content.heroVerseCitation]
        .filter(Boolean)
        .join(' - '),
  };

  const ctaProps = {
    ...(content.ctaTitle ? { title: content.ctaTitle } : {}),
    ...(content.ctaBody ? { body: content.ctaBody } : {}),
    ...(content.ctaPrimaryLabel
      ? { primaryLabel: content.ctaPrimaryLabel }
      : {}),
    ...(content.ctaSecondaryLabel
      ? { secondaryLabel: content.ctaSecondaryLabel }
      : {}),
    ...(content.social?.whatsapp
      ? { whatsappUrl: content.social.whatsapp }
      : {}),
  };

  return (
    <div className={`${theme === 'dark' ? 'dark' : ''}`}>
      <div className="min-h-screen bg-cream dark:bg-ink-900 text-cocoa-900 dark:text-white transition-colors">
        {/* Navbar */}
        <Navbar
          onOpenContact={() => setShowContactModal(true)}
          overHero={isSectionVisible('hero')}
        />
        {!isSectionVisible('hero') && <div className="h-[72px] lg:h-[84px] bg-ink-950" />}

        {/* Hero Section */}
        {isSectionVisible('hero') && (
          <HeroSection
            content={normalizedContent}
            heroMedia={heroMedia}
            whatsappUrl={content.social?.whatsapp}
          />
        )}

        {/* About Section */}
        {isSectionVisible('about') && <AboutSection content={content} />}

        {/* Temporadas: fija, no depende del CMS */}
        <SeasonSection />

        {/* Mission & Vision Section */}
        {isSectionVisible('mission') && (
          <MissionVisionSection content={content} />
        )}

        {/* Values Section */}
        {isSectionVisible('values') && <ValuesSection values={values} />}

        {/* Weekly Meetings Section */}
        {isSectionVisible('meetings') && (
          <MeetingsSection meetings={meetings} />
        )}

        {/* Events Section */}
        {isSectionVisible('events') && (
          <EventsSection
            {...(content.eventsTitle ? { title: content.eventsTitle } : {})}
            {...(content.eventsBody ? { body: content.eventsBody } : {})}
            eventMedia={media.event}
          />
        )}

        {/* Gallery Section */}
        {isSectionVisible('gallery') && (
          <GallerySection
            {...(content.galleryTitle ? { title: content.galleryTitle } : {})}
            {...(content.galleryBody ? { body: content.galleryBody } : {})}
            galleryMedia={media.gallery}
          />
        )}

        {/* Resources Section */}
        {isSectionVisible('resources') && (
          <ResourcesSection
            {...(content.resourcesTitle
              ? { title: content.resourcesTitle }
              : {})}
            {...(content.resourcesBody ? { body: content.resourcesBody } : {})}
            resourcesMedia={media.resource}
          />
        )}

        {/* Testimonials Section */}
        {isSectionVisible('testimonials') && (
          <TestimonialsSection
            {...(content.testimonialsTitle
              ? { title: content.testimonialsTitle }
              : {})}
            {...(content.testimonialsBody
              ? { body: content.testimonialsBody }
              : {})}
            testimonialMedia={media.testimonial}
          />
        )}

        {/* Location Section */}
        {isSectionVisible('location') && <LocationSection content={content} />}

        {/* Social Links Section */}
        {isSectionVisible('social') && (
          <SocialLinksSection social={content.social} />
        )}

        {/* CTA Section */}
        <CTASection
          {...ctaProps}
          onOpenContact={() => setShowContactModal(true)}
        />

        {/* Footer */}
        <Footer
          addressLabel={content.addressLabel}
          social={content.social}
          onOpenContact={() => setShowContactModal(true)}
          {...(visitorMetrics?.year !== undefined
            ? { visitorYear: visitorMetrics.year }
            : {})}
          {...(visitorMetrics?.visitorNumber !== undefined
            ? { visitorNumber: visitorMetrics.visitorNumber }
            : {})}
          {...(visitorMetrics?.uniqueVisitorsCount !== undefined
            ? { uniqueVisitorsCount: visitorMetrics.uniqueVisitorsCount }
            : {})}
        />

        <CookieNoticeBanner />
        <ContactModal
          isOpen={showContactModal}
          onClose={() => setShowContactModal(false)}
        />
      </div>
    </div>
  );
}
