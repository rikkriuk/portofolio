import ContantSection from "./components/ContantSection";
import EducationSection from "./components/EducationSection";
import HeroSection from "./components/HeroSection";
import InsightSection from "./components/InsightSection";
import ProjectSection from "./components/ProjectSection";
import StackSection from "./components/StackSection";
import WorkSection from "./components/WorkSection";

type HomePageProps = {
  onOpenResume: () => void;
};

const HomePage = ({ onOpenResume }: HomePageProps) => {
  return (
    <>
      <HeroSection onOpenResume={onOpenResume} />
      <StackSection />
      <ProjectSection />
      <WorkSection />
      <EducationSection />
      <InsightSection />
      <ContantSection />
    </>
  );
};

export default HomePage;
