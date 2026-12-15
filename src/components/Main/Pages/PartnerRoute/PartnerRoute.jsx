import { Navigate, useParams } from 'react-router-dom';
import OurPartnersPage from '../OurPartnersPage/OurPartnersPage';

// Every partner page is built from the admin fields with one template.
export const PartnerRoute = () => {
    const { id } = useParams();
    return <OurPartnersPage key={id} />;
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

// Old admin addresses of the Partners section (/admin/platforms/...).
export const OldAdminPlatformRedirect = () => {
    const { id } = useParams();
    return (
        <Navigate
            to={id ? `/admin/partners/edit/${id}` : '/admin/partners'}
            replace
        />
    );
};
