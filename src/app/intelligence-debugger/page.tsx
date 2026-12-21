import { notFound } from 'next/navigation';
import { DarrenRuleDebugger } from '@/components/intelligence/DarrenRuleDebugger';

/** Local developer tool. The production route intentionally does not render. */
export default function IntelligenceDebuggerPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <DarrenRuleDebugger />;
}
