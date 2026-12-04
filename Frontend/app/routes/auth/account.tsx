import type { LoaderFunctionArgs } from "react-router";
import { AccountPage } from "@/pages/auth/AccountPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    path: "/account",
  });
}

export const meta = metaFromLoader;
export default AccountPage;
