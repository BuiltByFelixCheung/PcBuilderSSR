import type { LoaderFunctionArgs } from "react-router";
import { LoginPage } from "@/pages/auth/LoginPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    guest: true,
    path: "login",
  });
}

export const meta = metaFromLoader;
export default LoginPage;
