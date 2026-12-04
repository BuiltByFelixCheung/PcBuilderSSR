import type { LoaderFunctionArgs } from "react-router";
import { SocketListPage } from "@/pages/master-data/sockets/SocketListPage";
import { metaFromLoader } from "@/seo/router-meta";
import { loadPrivatePage } from "@/ssr/loaders";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadPrivatePage(request, {
    role: "Admin",
    path: "master-data/sockets",
  });
}

export const meta = metaFromLoader;
export default SocketListPage;
