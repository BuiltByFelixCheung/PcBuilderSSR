import type { LoaderFunctionArgs } from "react-router";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    guest: true,
    path: "forgot-password",
  });
}

export const meta = metaFromLoader;
export default ForgotPasswordPage;
