import { useNavigate, useSearchParams } from 'react-router-dom';


// Builds a link into the owner funnel with source tags; HubSpot gets them via pageUri of /contact-us.
export const leadLink = (path, { service, from } = {}) => {
    const params = new URLSearchParams();
    if (service) params.set('service', service);
    if (from) params.set('from', from);
    const query = params.toString();
    return query ? `${path}?${query}` : path;
};

// Sends the visitor to the request form, keeping the ?from= the page was opened with.
export const useLeadNavigate = (defaultFrom) => {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    return (service) =>
        navigate(
            leadLink('/contact-us', {
                service,
                from: params.get('from') || defaultFrom,
            }),
        );
};
