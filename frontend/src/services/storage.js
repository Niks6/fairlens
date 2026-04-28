/**
 * Client-side helpers for GCS uploads via signed URLs from your backend if needed.
 * Direct uploads use backend multipart endpoints in this demo.
 */
export async function uploadViaPresigned(_file, _signedUrl) {
  throw new Error("Implement signed URL flow with backend /dataset/signed-upload if required.");
}
