import { useMediaStore } from "./useMediaStore";

export async function runMediaStoreSmokeTest(): Promise<void> {
  const store = useMediaStore.getState();

  const testUrl = `/images/test-${crypto.randomUUID()}.jpg`;

  let mediaId: string | undefined;

  try {
    // TEST 1: Create media

    mediaId = await store.addUrlMedia({
      name: "Test Image",
      type: "image",
      url: testUrl,
    });

    const createdMedia = store.getMediaById(mediaId);

    if (!createdMedia) {
      throw new Error("Create media failed.");
    }

    console.log("PASS: Create media");

    // TEST 2: Rename media

    await store.renameMedia(mediaId, "Updated Test Image");

    const updatedMedia = store.getMediaById(mediaId);

    if (updatedMedia?.name !== "Updated Test Image") {
      throw new Error("Rename media failed.");
    }

    console.log("PASS: Rename media");

    // TEST 3: Duplicate URL validation

    let duplicateRejected = false;

    try {
      store.addUrlMedia({
        name: "Duplicate Image",
        type: "image",
        url: testUrl,
      });
    } catch {
      duplicateRejected = true;
    }

    if (!duplicateRejected) {
      throw new Error("Duplicate URL validation failed.");
    }

    console.log("PASS: Duplicate URL validation");

    // TEST 4: Invalid URL validation

    let invalidUrlRejected = false;

    try {
      store.addUrlMedia({
        name: "Invalid Image",
        type: "image",
        url: "not-a-valid-url",
      });
    } catch {
      invalidUrlRejected = true;
    }

    if (!invalidUrlRejected) {
      throw new Error("Invalid URL validation failed.");
    }

    console.log("PASS: Invalid URL validation");

    // TEST 5: Delete media

    store.deleteMedia(mediaId);

    if (store.getMediaById(mediaId)) {
      throw new Error("Delete media failed.");
    }

    console.log("PASS: Delete media");

    console.log("All Media Store smoke tests passed!");
  } finally {
    if (mediaId && store.getMediaById(mediaId)) {
      store.deleteMedia(mediaId);
    }
  }
}
