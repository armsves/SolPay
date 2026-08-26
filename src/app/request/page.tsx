import { SiteNav } from "../components/SiteNav";
import { RequestPaymentForm } from "../components/RequestPaymentForm";

export default function RequestPage() {
  return (
    <main className="flex flex-1 flex-col">
      <SiteNav />
      <RequestPaymentForm />
    </main>
  );
}
