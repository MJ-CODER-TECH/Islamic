import { useSEO } from '../hooks/useSEO.js';
import { HomeHero, QuickAccess } from '../components/home/HomeHero.jsx';
import {
  AboutPreview,
  FeaturedContent,
  UpcomingEventsPreview,
  LatestNewsPreview,
  LecturesPreview,
} from '../components/home/HomeMain.jsx';
import {
  AppPromo,
  CommunityImpact,
  Newsletter,
  FinalCTA,
} from '../components/home/HomeClosing.jsx';

export default function Home() {
  useSEO({
    title: '',
    description:
      'Sunni Dawate Islami — Connecting hearts through faith and knowledge. Discover the Quran, lectures, events and community resources.',
  });

  return (
    <>
      <HomeHero />
      <QuickAccess />
      <AboutPreview />
      <FeaturedContent />
      <UpcomingEventsPreview />
      <LatestNewsPreview />
      <LecturesPreview />
      <AppPromo />
      <CommunityImpact />
      <Newsletter />
      <FinalCTA />
    </>
  );
}
