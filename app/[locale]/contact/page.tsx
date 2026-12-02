import ProjectInfoPage, { type InfoProps } from "@/components/layout/ProjectInfoPage";

export default function Page(props: InfoProps) {
  return <ProjectInfoPage {...props} kind="contact" />;
}
