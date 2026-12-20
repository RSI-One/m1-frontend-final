import { apiPost } from "./client";

interface CreatedResource {
  id: string;
}

export function requestAircraftSourcing(selectedAircraftModel: string): Promise<unknown> {
  return apiPost(
    "/buyer/e-acquisition/leads",
    { selected_aircraft_model: selectedAircraftModel },
    { auth: true },
  );
}

export function requestListingMeeting(
  listingId: string,
  payload: { preferred_time: string; message?: string },
): Promise<unknown> {
  return apiPost(
    `/listings/${encodeURIComponent(listingId)}/meeting-requests`,
    payload,
    { auth: true },
  );
}

export function startListingAcquisition(listingId: string): Promise<CreatedResource> {
  return apiPost(
    "/buyer/acquisitions",
    { listing_id: listingId },
    { auth: true },
  );
}

export function startListingConversation(listingId: string): Promise<CreatedResource> {
  return apiPost(
    "/conversations",
    { listing_id: listingId },
    { auth: true },
  );
}

export function reportListing(listingId: string, reason: string): Promise<unknown> {
  return apiPost(
    `/listings/${encodeURIComponent(listingId)}/report`,
    { reason },
    { auth: true },
  );
}
