import { redirect } from "next/navigation";

// Legacy customer links enter the new enquiry flow without trusting a URL lead ID.
export default function CheckoutPage() {
  redirect("/checkout/new");
}
