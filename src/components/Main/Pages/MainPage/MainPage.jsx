import { Helmet } from 'react-helmet-async';
import HeroSection from './HeroSection/HeroSection';
import MainPageAssets from './MainPageAssets/MainPageAssets';
import MainPageAggregator from './MainPageAggregator/MainPageAggregator';
import MainPageFragment from './MainPageFragment/MainPageFragment';
import MainPageMarket from './MainPageMarket/MainPageMarket';
import MainPageProjects from './MainPageProjects/MainPageProjects';
import MainPagePlatforms from './MainPagePlatforms/MainPagePlatforms';
import MainPageForm from './MainPageForm/MainPageForm';
import MainPageNews from './MainPageNews/MainPageNews';
import MainPageTotalAmount from './MainPageTotalAmount/MainPageTotalAmount';
import classes from './MainPage.module.css';

const MainPage = () => {
    const schemaData = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                '@id': 'https://unitstake.com/#website',
                url: 'https://unitstake.com/',
                name: 'UnitStake',
                publisher: { '@id': 'https://unitstake.com/#organization' },
            },
            {
                '@type': 'Organization',
                '@id': 'https://unitstake.com/#organization',
                name: 'UnitStake',
                legalName: 'UNIT STAKE LIMITED',
                url: 'https://unitstake.com/',
                logo: 'https://unitstake.com/icon-512.png',
                description:
                    'UnitStake Aggregator is an independent informational aggregator focused on tokenized assets, platforms, and projects in the RWA (Real World Assets) space.',
                email: 'support@unitstake.com',
                address: {
                    '@type': 'PostalAddress',
                    streetAddress: '124 City Road',
                    addressLocality: 'London',
                    postalCode: 'EC1V 2NX',
                    addressCountry: 'GB',
                },
                contactPoint: [
                    {
                        '@type': 'ContactPoint',
                        contactType: 'customer support',
                        email: 'support@unitstake.com',
                    },
                    {
                        '@type': 'ContactPoint',
                        contactType: 'partnerships',
                        email: 'partners@unitstake.com',
                    },
                    {
                        '@type': 'ContactPoint',
                        contactType: 'sales',
                        email: 'bd@unitstake.com',
                    },
                ],
                sameAs: [
                    'https://www.linkedin.com/company/unit-stake/',
                    'https://www.instagram.com/unitstake',
                    'https://www.threads.com/@unitstake',
                ],
            },
        ],
    };

    return (
        <>
            <Helmet>
                <title>RWA Tokenization Aggregator: Platforms & Projects</title>
                <meta
                    name="description"
                    content="Compare tokenized real-world asset platforms and projects in one structured view. Independent RWA market data, verification and research, not advice."
                />
                <meta
                    property="og:title"
                    content="UnitStake — RWA Tokenization Aggregator"
                />
                <meta
                    property="og:description"
                    content="Navigate the market of tokenized assets and RWA tokenization with confidence. Discover verified platforms, fractional ownership opportunities, and real-time data in one place."
                />
                <meta
                    property="og:image"
                    content="https://unitstake.com/social_image.png"
                />
                <meta
                    property="og:image:secure_url"
                    content="https://unitstake.com/social_image.png"
                />
                <meta property="og:image:width" content="1200" />
                <meta property="og:image:height" content="630" />
                <meta property="og:url" content="https://unitstake.com" />
                <meta property="og:type" content="website" />
                <meta property="og:site_name" content="UnitStake" />
                <link rel="canonical" href="https://unitstake.com" />
                <script type="application/ld+json">
                    {JSON.stringify(schemaData)}
                </script>
            </Helmet>
            <main className={classes.mainPage}>
                <HeroSection />
                <MainPageAssets />
                <MainPageTotalAmount />
                <MainPageAggregator />
                <MainPageFragment />
                <MainPageMarket />
                <MainPageProjects />
                {/* <MainPagePlatforms /> */}
                <MainPageForm />
                <MainPageNews />
            </main>
        </>
    );
};

export default MainPage;
