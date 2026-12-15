import { ID, storage, BUCKET_ID } from '../../../../../lib/appwrite';

// Fields of the public partner page (/partners/:slug) that are filled in the
// admin: Clients, About, Our Foundation and the Partnership block.
export const EMPTY_PARTNER_PAGE = {
    clients: '',
    about: '',
    mission: '',
    vision: '',
    core_values: '',
    ethos: '',
    short_name: '',
    partnership_text: '',
    partnership_image_url: '',
};

const TEXT_KEYS = Object.keys(EMPTY_PARTNER_PAGE).filter(
    (key) => key !== 'partnership_image_url',
);

export const partnerPageFromRow = (row) =>
    Object.fromEntries(
        Object.keys(EMPTY_PARTNER_PAGE).map((key) => [key, row?.[key] || '']),
    );

// Uploads a newly chosen partnership image and returns the values to save.
// Empty texts are saved as null so the page treats them as "not filled".
export const partnerPageToRow = async (fields, partnershipImageFile) => {
    let imageUrl = fields.partnership_image_url || null;
    if (partnershipImageFile) {
        const uploaded = await storage.createFile(
            BUCKET_ID,
            ID.unique(),
            partnershipImageFile,
        );
        imageUrl = `${storage.client.config.endpoint}/storage/buckets/${BUCKET_ID}/files/${uploaded.$id}/view?project=${storage.client.config.project}`;
    }
    const row = { partnership_image_url: imageUrl };
    TEXT_KEYS.forEach((key) => {
        const value = (fields[key] || '').trim();
        row[key] = value || null;
    });
    return row;
};
