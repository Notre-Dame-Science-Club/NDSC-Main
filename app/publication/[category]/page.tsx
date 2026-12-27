"use client";

import { useParams } from "next/navigation";
import Press from "../Press";

export default function PublicationArchivePage() {
  const { category } = useParams<{category: string}>();
  return <Press key={category} category={category}/>;
}
