import type { LoaderFunctionArgs } from "react-router";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    guest: true,
    path: "register",
  });
}

export const meta = metaFromLoader;
export default RegisterPage;
