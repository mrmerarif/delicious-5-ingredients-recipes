import InfoPage, { infoPageMetadata, type InfoPageProps } from "@/components/legal/InfoPage";

export function generateMetadata(props: InfoPageProps) {
  return infoPageMetadata("contact", props);
}

export default function Page(props: InfoPageProps) {
  return <InfoPage page="contact" {...props} />;
}
