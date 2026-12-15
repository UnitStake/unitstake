import { Navigate, useParams } from 'react-router-dom';
import PlatformPage from '../PlatformsPage/PlatformPage/PlatformPage';
import OurPartnersPage from '../OurPartnersPage/OurPartnersPage';

// Partners that already have a page in the Brickken design.
// Everyone else is shown with the standard partner page.
const BRICKKEN_DESIGN_SLUGS = ['brickken-partners'];

export const PartnerRoute = () => {
    const { id } = useParams();
    return BRICKKEN_DESIGN_SLUGS.includes(id) ? (
        <OurPartnersPage key={id} />
    ) : (
        <PlatformPage key={id} />
    );
};

// Old addresses inside the app. On unitstake.com these are 301 redirects
// in vercel.json; this only covers local runs and in-app links.
export const OldPlatformRedirect = () => {
    const { id } = useParams();
    return <Navigate to={id ? `/partners/${id}` : '/partners'} replace />;
};

export const OldServiceProviderRedirect = () => {
    const { id } = useParams();
    return <Navigate to={`/service-providers/${id}`} replace />;
};
