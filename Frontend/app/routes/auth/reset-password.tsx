import type { LoaderFunctionArgs } from "react-router";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { metaFromLoader, privateMeta } from "@/seo/router-meta";


export async function loader({ request }: LoaderFunctionArgs) {
  return { meta: privateMeta(request, "/reset-password") };
}

export const meta = metaFromLoader;
export default ResetPasswordPage;
