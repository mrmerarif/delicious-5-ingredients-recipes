import InfoPage, { infoPageMetadata, type InfoPageProps } from "@/components/legal/InfoPage";

export function generateMetadata(props: InfoPageProps) {
  return infoPageMetadata("privacy", props);
}

export default function Page(props: InfoPageProps) {
  return <InfoPage page="privacy" {...props} />;
}
