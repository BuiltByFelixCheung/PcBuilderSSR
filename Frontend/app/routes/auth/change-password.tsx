import type { LoaderFunctionArgs } from "react-router";
import { ChangePasswordPage } from "@/pages/auth/ChangePasswordPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    path: "/change-password",
  });
}

export const meta = metaFromLoader;
export default ChangePasswordPage;
