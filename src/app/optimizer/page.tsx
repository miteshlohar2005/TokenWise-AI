import { Footer } from "../../components/layout/Footer";
import { Navbar } from "../../components/layout/Navbar";
import { OptimizerWorkspace } from "../../components/optimizer/OptimizerWorkspace";

export default function OptimizerPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <OptimizerWorkspace />
      </main>
      <Footer />
    </div>
  );
}
