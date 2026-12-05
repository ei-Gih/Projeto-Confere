import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { Home } from "./pages/Home";
import { About } from "./pages/About";
import { HowItWorks } from "./pages/HowItWorks";
import { Results } from "./pages/Results";
import { NotFound } from "./pages/NotFound";
import { VerificationForm } from "./components/verification/VerificationForm";
import { Laboratorio } from "./pages/Laboratorio";
import { verifications } from "./data/verifications";
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="sobre" element={<About />} />
          <Route path="como-funciona" element={<HowItWorks />} />
          <Route path="resultado" element={<Results />} />
          {verifications.map((v) => (
            <Route
              key={v.type}
              path={`verificar/${v.type}`}
              element={<VerificationForm key={v.type} type={v.type} />}
            />
          ))}
          {import.meta.env.DEV && (
            <Route path="laboratorio" element={<Laboratorio />} />
          )}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
