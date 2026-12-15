import {
    tablesDB,
    DATABASE_ID,
    TABLE_ID_PLATFORMS,
} from '../../../../../lib/appwrite';

// Secret link to an unpublished partner page for leads:
// https://unitstake.com/partners/<slug>?preview=<token>
// The token is kept in the partner row (column preview_token).

const SITE_URL = 'https://unitstake.com';

// 40 hex characters (160 random bits).
const generatePreviewToken = () => {
    const bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const partnerShareLink = (slug, token) =>
    `${SITE_URL}/partners/${slug}?preview=${token}`;

const saveToken = async (rowId, token) => {
    await tablesDB.updateRow({
        databaseId: DATABASE_ID,
        tableId: TABLE_ID_PLATFORMS,
        rowId,
        data: { preview_token: token },
    });
    return token;
};

const copyText = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
};

// Result for the admin UI: the token in use, the full link (if any) and
// whether it reached the clipboard (if not, the UI shows the link to copy).
const done = async (slug, token) => {
    const link = partnerShareLink(slug, token);
    return { token, link, copied: await copyText(link) };
};

// Copies the share link, creating and saving a token first if there is none.
export const copyShareLink = async ({ $id, slug, preview_token }) => {
    try {
        const token =
            preview_token || (await saveToken($id, generatePreviewToken()));
        return await done(slug, token);
    } catch (error) {
        console.error('Error creating share link:', error);
        alert(`Failed to create the share link: ${error.message}`);
        return { token: preview_token || '', link: '', copied: false };
    }
};

// Replaces the token after confirmation: the old link stops working.
// Returns null if the admin cancels.
export const resetShareLink = async ({ $id, slug, preview_token }) => {
    if (
        !window.confirm(
            'Create a new share link? The old link will stop working for everyone who has it.',
        )
    ) {
        return null;
    }
    try {
        return await done(slug, await saveToken($id, generatePreviewToken()));
    } catch (error) {
        console.error('Error resetting share link:', error);
        alert(`Failed to reset the share link: ${error.message}`);
        return { token: preview_token || '', link: '', copied: false };
    }
};
