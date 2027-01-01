import { Suspense } from "react";
import Report from "../../../components/results/Report";
export function generateStaticParams(){ return [{id:"report"}] }
export default function Results(){return <Suspense><Report/></Suspense>}
