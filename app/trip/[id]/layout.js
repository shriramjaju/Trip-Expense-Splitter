import TripShell from '@/components/TripShell';

export default async function TripLayout({ children, params }) {
  const { id } = await params;
  return <TripShell tripId={id}>{children}</TripShell>;
}