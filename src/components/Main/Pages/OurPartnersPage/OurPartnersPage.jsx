import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
    tablesDB,
    DATABASE_ID,
    TABLE_ID_PLATFORMS,
    TABLE_ID_PROJECTS,
    Query,
    TABLE_ID_TEAMS,
    account,
} from '../../../../lib/appwrite';
import { Helmet } from 'react-helmet-async';
import ExternalLink from '../../../ExternalLink/ExternalLink';
import AssetsPageFaq from '../AssetsPage/AssetsPageFaq/AssetsPageFaq';
import {
    foundFirstCurrencySymbol,
    foundSecondCurrencySymbol,
    formatAssetLabel,
} from '../../../../utils/helpers';
import { isRobot } from '../../../../utils/isRobot';

import classes from './OurPartnersPage.module.css';

import platformImgNone from '../../../../assets/images/mainPageImages/platformImgNone.png';
import linkedinIcon from '../../../../assets/images/icons/linkedin.svg';
import telegramIcon from '../../../../assets/images/icons/telegram.svg';
import twitterIcon from '../../../../assets/images/icons/twitter.svg';
import shareBtnCopyIcon from '../../../../assets/images/icons/shareBtnCopy.svg';
import verifeidIcon from '../../../../assets/images/icons/verifeid.svg';
import locationMarkIcon from '../../../../assets/images/icons/locationMark.svg';

// The secret link token is compared exactly; short or empty tokens never match.
const isValidPreviewToken = (given, stored) =>
    typeof stored === 'string' &&
    stored.length >= 24 &&
    given.length === stored.length &&
    given === stored;

const linkIcon = (
    <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
    >
        <path
            d="M15 3H21V9"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <path
            d="M10.001 14L21.001 3"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <path
            d="M18 13V19C18 19.5304 17.7893 20.0391 17.4142 20.4142C17.0391 20.7893 16.5304 21 16 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V8C3 7.46957 3.21071 6.96086 3.58579 6.58579C3.96086 6.21071 4.46957 6 5 6H11"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

import statsIcon1 from '../../../../assets/images/partnerPageImages/ourPartnersPage/icon1.svg';
import statsIcon2 from '../../../../assets/images/partnerPageImages/ourPartnersPage/icon2.svg';
import statsIcon3 from '../../../../assets/images/partnerPageImages/ourPartnersPage/icon3.svg';
import statsIcon4 from '../../../../assets/images/partnerPageImages/ourPartnersPage/icon4.svg';
import statsIcon5 from '../../../../assets/images/partnerPageImages/ourPartnersPage/icon5.svg';
import statsIcon6 from '../../../../assets/images/partnerPageImages/ourPartnersPage/icon6.svg';
import statsIcon7 from '../../../../assets/images/partnerPageImages/ourPartnersPage/icon7.svg';
import statsIcon8 from '../../../../assets/images/partnerPageImages/ourPartnersPage/icon8.svg';
import partnershipIllustration from '../../../../assets/images/partnerPageImages/ourPartnersPage/partnershipIllustration.png';

const foundationFields = [
    { key: 'mission', title: 'Mission', icon: statsIcon5 },
    { key: 'vision', title: 'Vision', icon: statsIcon6 },
    { key: 'core_values', title: 'Values', icon: statsIcon7 },
    { key: 'ethos', title: 'Ethos', icon: statsIcon8 },
];

const splitParagraphs = (text) =>
    (text || '')
        .split(/\n\s*\n/)
        .map((part) => part.trim())
        .filter(Boolean);

const OurPartnersPage = () => {
    const { id: platformSlug } = useParams();
    const [searchParams] = useSearchParams();
    const previewToken = searchParams.get('preview') || '';
    const navigate = useNavigate();

    const [data, setData] = useState({});
    const [projects, setProjects] = useState([]);
    const [projectsTotal, setProjectsTotal] = useState(0);
    const [team, setTeam] = useState([]);
    const [copied, setCopied] = useState(false);
    // null for a published partner; 'admin' when a signed-in admin views an
    // unpublished partner; 'share' when it is opened with its secret ?preview link.
    const [draftMode, setDraftMode] = useState(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [targetUrl, setTargetUrl] = useState('');

    useEffect(() => {
        const fetchPlatformData = async () => {
            try {
                const response = await tablesDB.listRows({
                    databaseId: DATABASE_ID,
                    tableId: TABLE_ID_PLATFORMS,
                    queries: [Query.equal('slug', platformSlug)],
                });

                const row = response.rows[0];
                if (!row) {
                    navigate('/partners', { replace: true });
                    return;
                }

                // An unpublished partner is shown only with its secret share
                // link (?preview=<token>) or to someone signed in to the admin;
                // everyone else goes to the list.
                let mode = null;
                if (!row.is_published) {
                    // Robots never get the page by the secret link, so the
                    // Hado SEO prerenderer cannot store the draft.
                    if (
                        !isRobot() &&
                        isValidPreviewToken(previewToken, row.preview_token)
                    ) {
                        mode = 'share';
                    } else {
                        try {
                            await account.get();
                            mode = 'admin';
                        } catch {
                            navigate('/partners', { replace: true });
                            return;
                        }
                    }
                }

                const responseProjects = await tablesDB.listRows({
                    databaseId: DATABASE_ID,
                    tableId: TABLE_ID_PROJECTS,
                    queries: [
                        Query.equal('is_published', true),
                        Query.equal('platform_id', response.rows[0].$id),
                        Query.orderDesc('$createdAt'),
                        Query.limit(3),
                    ],
                });

                const responseTeam = await tablesDB.listRows({
                    databaseId: DATABASE_ID,
                    tableId: TABLE_ID_TEAMS,
                    queries: [Query.equal('platform_id', response.rows[0].$id)],
                });

                setDraftMode(mode);
                setData(row);
                setProjects(responseProjects.rows);
                setProjectsTotal(responseProjects.total || 0);
                setTeam(responseTeam.rows);
            } catch (error) {
                console.error('Error fetching platform data:', error);
                alert('Failed to load partner data.');
                navigate('/partners');
            }
        };
        fetchPlatformData();
    }, [platformSlug, previewToken, navigate]);

    const dateFormatter = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    };

    // Share buttons always use the clean address: a secret ?preview link must
    // never leave the page through them.
    const pageUrl = `https://unitstake.com/partners/${platformSlug}`;
    const shareUrl = encodeURIComponent(pageUrl);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(pageUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const contentBlocks = (data?.text_blocks || [])
        .map((block) => {
            try {
                return typeof block === 'string' ? JSON.parse(block) : block;
            } catch (error) {
                console.error('Content block parsing error:', error);
                return null;
            }
        })
        .filter(Boolean);

    const getFirstImageUrl = (rawArray) => {
        if (!Array.isArray(rawArray) || rawArray.length === 0) {
            return null;
        }

        for (const jsonString of rawArray) {
            try {
                const parsedObj = JSON.parse(jsonString);

                if (parsedObj && parsedObj.type === 'image') {
                    return parsedObj.value;
                }
            } catch (error) {
                console.error('Error parsing array element:', error);
            }
        }

        return null;
    };

    const handleExternalLinkClick = (e, url) => {
        e.preventDefault();
        setTargetUrl(url);
        setIsModalOpen(true);
    };

    const handleConfirmTransition = () => {
        setIsModalOpen(false);
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
    };

    const sections = [];
    let currentSection = null;

    contentBlocks.forEach((block) => {
        if (block.type === 'h4') {
            if (currentSection) {
                sections.push(currentSection);
            }
            currentSection = {
                titleBlock: block,
                blocks: [],
                isCollapsible: true,
            };
        } else {
            if (!currentSection) {
                currentSection = {
                    titleBlock: null,
                    blocks: [],
                    isCollapsible: false,
                };
            }
            currentSection.blocks.push(block);
        }
    });

    if (currentSection) {
        sections.push(currentSection);
    }

    const renderBlock = (block, index) => {
        switch (block.type) {
            case 'h4':
                return (
                    <h4 key={index} className={classes.contentHeading}>
                        {block.value}
                    </h4>
                );
            case 'h5':
                return (
                    <h5 key={index} className={classes.contentSubtitle}>
                        {block.value}
                    </h5>
                );
            case 'b':
                return (
                    <b key={index} className={classes.contentBoldTxt}>
                        {block.value}
                    </b>
                );
            case 'p':
                return (
                    <p key={index} className={classes.contentText}>
                        {block.value}
                    </p>
                );
            case 'ul':
                return (
                    <ul key={index} className={classes.contentList}>
                        {Array.isArray(block.value) &&
                            block.value.map((item, i) => (
                                <li key={i} className={classes.contentListItem}>
                                    <span></span>
                                    {item}
                                </li>
                            ))}
                    </ul>
                );
            case 'image':
                return (
                    <div key={index} className={classes.contentImageWrapper}>
                        <img
                            src={block.value}
                            alt="Partner detail"
                            className={classes.contentImage}
                        />
                    </div>
                );
            case 'imageTab':
                return (
                    <div key={index} className={classes.contentImageWrapperTab}>
                        <img
                            src={block.value}
                            alt="Partner detail"
                            className={classes.contentImage}
                        />
                    </div>
                );
            case 'imageMob':
                return (
                    <div key={index} className={classes.contentImageWrapperMob}>
                        <img
                            src={block.value}
                            alt="Partner detail"
                            className={classes.contentImage}
                        />
                    </div>
                );
            default:
                return null;
        }
    };

    const assetsLabel = data.assets
        ? `${foundFirstCurrencySymbol(data.platform_currency)}${formatAssetLabel(data.assets)} ${foundSecondCurrencySymbol(data.platform_currency)}`.trim()
        : '—';

    // Clients is filled in the admin; without it the number of projects is shown.
    const clientsStat = data.clients
        ? { title: data.clients, text: 'Clients' }
        : {
              title: data.total_projects || projectsTotal || '—',
              text: 'Projects',
          };

    const partnerStats = [
        {
            id: 1,
            title: assetsLabel,
            text: 'Total Tokenized Asset Volume',
            icon: statsIcon1,
        },
        { id: 2, ...clientsStat, icon: statsIcon2 },
        {
            id: 3,
            title:
                Array.isArray(data.jurisdiction) && data.jurisdiction.length
                    ? data.jurisdiction.join(', ')
                    : '—',
            text: 'Jurisdiction',
            icon: statsIcon3,
        },
        {
            id: 4,
            title: data.platform_age ? `Since ${data.platform_age}` : '—',
            text: 'Operating',
            icon: statsIcon4,
        },
    ];

    const aboutParagraphs = splitParagraphs(data.about);
    const hasAbout = aboutParagraphs.length > 0 || contentBlocks.length > 0;

    const foundation = foundationFields
        .map((item) => ({ ...item, text: (data[item.key] || '').trim() }))
        .filter((item) => item.text);

    const partnershipText = (data.partnership_text || '').trim();
    const partnershipName = (data.short_name || data.name || '').trim();

    const schemaData = {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `https://unitstake.com/partners/${platformSlug}#organization`,
        name: data.name,
        description: data.description,
        url: data.platform_website,
        logo: data.logo,
        foundingDate: data.platform_age,
        mainEntityOfPage: `https://unitstake.com/partners/${platformSlug}`,
    };

    return (
        <>
            <Helmet>
                <title>
                    {data.name ? `${data.name} | UnitStake` : 'Partner Details'}
                </title>
                {draftMode && (
                    <meta name="robots" content="noindex, nofollow" />
                )}
                <meta
                    name="description"
                    content={
                        data.description
                            ? data.description.slice(0, 160)
                            : 'Partner overview and details.'
                    }
                />
                <meta property="og:title" content={data.name} />
                <meta
                    property="og:description"
                    content={
                        data.description ||
                        'Navigate the market of tokenized assets and RWA tokenization with confidence. Discover verified partners, fractional ownership opportunities, and real-time data in one place.'
                    }
                />
                <meta
                    property="og:image"
                    content={
                        data.image_url
                            ? data.image_url
                            : 'https://unitstake.com/social_image.png'
                    }
                />
                <meta
                    property="og:url"
                    content={`https://unitstake.com/partners/${platformSlug}`}
                />
                <meta property="og:type" content="website" />
                <meta property="og:site_name" content="UnitStake" />
                <link
                    rel="canonical"
                    href={`https://unitstake.com/partners/${platformSlug}`}
                />
                <script type="application/ld+json">
                    {JSON.stringify(schemaData)}
                </script>
            </Helmet>
            {draftMode && (
                <div className={classes.draftBanner} role="status">
                    {draftMode === 'share'
                        ? 'Preview for review — not published yet'
                        : 'Draft — not published. Only visible to admins'}
                </div>
            )}
            <main className={classes.platformPage}>
                <section className={classes.info}>
                    <div className="wrapper">
                        <div className={classes.legalTxt}>
                            This content is for informational purposes only and
                            does not constitute a financial promotion,
                            investment advice, or a recommendation to buy or
                            sell any asset. Information on this page is sourced
                            from the issuer and displayed as provided.
                        </div>
                        <div className={classes.mainInfoContainer}>
                            <div className={classes.mainInfo}>
                                {/* <p className={classes.updatedDate}>
                                    The information on this page was updated on{' '}
                                    {dateFormatter(data.$updatedAt)}
                                </p> */}
                                <div className={classes.identity}>
                                    <div className={classes.logo}>
                                        {data.image_url ? (
                                            <img
                                                src={data.image_url}
                                                alt="logo"
                                            />
                                        ) : (
                                            <img
                                                src={platformImgNone}
                                                alt="logo"
                                            />
                                        )}
                                    </div>
                                    <div className={classes.name}>
                                        {data.name}
                                    </div>
                                </div>
                                {data.description && (
                                    <div
                                        className={classes.platformDescription}
                                    >
                                        {data.description}
                                    </div>
                                )}
                            </div>
                            <div className={classes.shareButtons}>
                                Share
                                <a
                                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={classes.shareBtn}
                                >
                                    <img src={linkedinIcon} alt="linkedin" />
                                </a>
                                <a
                                    href={`https://t.me/share/url?url=${shareUrl}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={classes.shareBtn}
                                >
                                    <img src={telegramIcon} alt="telegram" />
                                </a>
                                <a
                                    href={`https://x.com/intent/tweet?url=${shareUrl}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={classes.shareBtn}
                                >
                                    <img src={twitterIcon} alt="twitter" />
                                </a>
                                <div
                                    onClick={copyToClipboard}
                                    className={classes.shareBtn}
                                >
                                    <img
                                        src={shareBtnCopyIcon}
                                        alt="share link"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className={classes.secondaryInfo}>
                            {/* <div className={classes.secondaryInfoNumbers}>
                                <div
                                    className={classes.secondaryInfoNumbersBox}
                                >
                                    <h3>Total Tokenized Asset Volume</h3>
                                    <h4>
                                        {data.assets
                                            ? `${foundFirstCurrencySymbol(data.platform_currency)}${formatAssetLabel(data.assets)} ${foundSecondCurrencySymbol(data.platform_currency)}`
                                            : '—'}
                                    </h4>
                                </div>
                                <div
                                    className={classes.secondaryInfoNumbersBox}
                                >
                                    <h3>Operating since</h3>
                                    <p>
                                        {data.platform_age
                                            ? data.platform_age
                                            : '—'}
                                    </p>
                                </div>
                                <div
                                    className={classes.secondaryInfoNumbersBox}
                                >
                                    <h3>Projects</h3>
                                    <h4>
                                        {data.total_projects
                                            ? data.total_projects
                                            : '—'}
                                    </h4>
                                </div>
                                <div
                                    className={classes.secondaryInfoNumbersBox}
                                >
                                    <h3>Jurisdiction</h3>
                                    <p>
                                        {data.jurisdiction
                                            ? data.jurisdiction.join(', ')
                                            : '—'}
                                    </p>
                                </div>
                            </div> */}
                            {data.platform_website && (
                                <div className={classes.secondaryInfoLink}>
                                    <a
                                        href={data.platform_website}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) =>
                                            handleExternalLinkClick(
                                                e,
                                                data.platform_website,
                                            )
                                        }
                                    >
                                        Visit Partner Website
                                        {linkIcon}
                                    </a>
                                </div>
                            )}
                        </div>
                        <div className={classes.partnerStats}>
                            {partnerStats.map((item) => (
                                <div
                                    key={item.id}
                                    className={classes.statsItem}
                                >
                                    <img src={item.icon} alt={item.text} />
                                    <h4>{item.title}</h4>
                                    <p>{item.text}</p>
                                </div>
                            ))}
                        </div>
                        {hasAbout && (
                            <div className={classes.aboutPartner}>
                                <h4>About the Partner</h4>
                                <div className={classes.aboutPartnerTxt}>
                                    {aboutParagraphs.map((paragraph, index) => (
                                        <p key={`about-${index}`}>
                                            {paragraph}
                                        </p>
                                    ))}
                                    {sections.map((section, sIndex) => (
                                        <div
                                            key={`block-${sIndex}`}
                                            className={
                                                classes.aboutPartnerBlocks
                                            }
                                        >
                                            {section.titleBlock &&
                                                renderBlock(
                                                    section.titleBlock,
                                                    'title',
                                                )}
                                            {section.blocks.map(
                                                (block, bIndex) =>
                                                    renderBlock(block, bIndex),
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {foundation.length > 0 && (
                            <div className={classes.core}>
                                <h4>Our Foundation</h4>
                                <div className={classes.coreExpertise}>
                                    {foundation.map((item) => (
                                        <div
                                            key={item.key}
                                            className={classes.coreItem}
                                        >
                                            <img
                                                src={item.icon}
                                                alt={item.title}
                                            />
                                            <h5>{item.title}</h5>
                                            <p>{item.text}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {partnershipText && (
                            <div className={classes.partnership}>
                                <div className={classes.partnershipTxt}>
                                    <h2>
                                        UnitStake × {partnershipName}{' '}
                                        Partnership
                                    </h2>
                                    {splitParagraphs(partnershipText).map(
                                        (paragraph, index) => (
                                            <p key={index}>{paragraph}</p>
                                        ),
                                    )}
                                </div>
                                {data.partnership_image_url ? (
                                    <img
                                        className={classes.partnershipImg}
                                        src={data.partnership_image_url}
                                        alt={`UnitStake × ${partnershipName} Partnership`}
                                    />
                                ) : (
                                    <img
                                        src={partnershipIllustration}
                                        alt="Partnership Illustration"
                                    />
                                )}
                            </div>
                        )}
                    </div>
                </section>
                {projects.length > 0 && (
                    <section className={classes.projects}>
                        <div className="wrapper">
                            <h2>Partner Projects</h2>
                            <div className={classes.projectsContainer}>
                                {projects.map((project, index) => (
                                    <div
                                        key={index}
                                        className={classes.projectsCard}
                                        onClick={() =>
                                            navigate(
                                                `/projects/${project.slug}`,
                                            )
                                        }
                                    >
                                        <div
                                            className={
                                                classes.projectsCardImage
                                            }
                                        >
                                            {getFirstImageUrl(
                                                project.content_blocks,
                                            ) ? (
                                                <img
                                                    src={getFirstImageUrl(
                                                        project.content_blocks,
                                                    )}
                                                    alt="project image"
                                                    className={
                                                        classes.projectsCardImg
                                                    }
                                                />
                                            ) : (
                                                <p>Project Image</p>
                                            )}
                                            {project.is_verified && (
                                                <div
                                                    className={
                                                        classes.projectVerified
                                                    }
                                                >
                                                    <div className="verifeidBox">
                                                        <img
                                                            src={verifeidIcon}
                                                            alt="verifeid"
                                                        />
                                                        Verified By UnitStake
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <div
                                            className={classes.projectsCardInfo}
                                        >
                                            <div
                                                className={
                                                    classes.projectsCardMainInfo
                                                }
                                            >
                                                <h3>{project.name}</h3>
                                                <p>{project.description}</p>
                                            </div>
                                            <div
                                                className={
                                                    classes.projectsCardProgressNumbers
                                                }
                                            >
                                                <h4>Funding Progress</h4>
                                                {project.current_investments >
                                                    0 &&
                                                    project.funding_goal >
                                                        0 && (
                                                        <p>
                                                            {`${foundFirstCurrencySymbol(project.project_currency)}${formatAssetLabel(project.current_investments)} ${foundSecondCurrencySymbol(project.project_currency)} `}
                                                            /
                                                            {` ${foundFirstCurrencySymbol(project.project_currency)}${formatAssetLabel(project.funding_goal)} ${foundSecondCurrencySymbol(project.project_currency)}`}
                                                        </p>
                                                    )}
                                            </div>
                                            <div
                                                className={
                                                    classes.projectsCardProgressBar
                                                }
                                            >
                                                <div
                                                    className={
                                                        classes.projectsCardProgressBarLine
                                                    }
                                                    style={{
                                                        width: `${Math.round(
                                                            (project.current_investments /
                                                                project.funding_goal) *
                                                                100,
                                                        )}%`,
                                                    }}
                                                ></div>
                                            </div>
                                            <div
                                                className={
                                                    classes.projectsCardStats
                                                }
                                            >
                                                <div
                                                    className={
                                                        classes.projectsCardStat
                                                    }
                                                >
                                                    <h4>Progress</h4>
                                                    {project.current_investments &&
                                                    project.funding_goal ? (
                                                        <p>
                                                            {Math.round(
                                                                (project.current_investments /
                                                                    project.funding_goal) *
                                                                    100,
                                                            )}
                                                            %
                                                        </p>
                                                    ) : (
                                                        <p>0%</p>
                                                    )}
                                                </div>
                                                <div
                                                    className={
                                                        classes.projectsCardStat
                                                    }
                                                >
                                                    <h4>Token Price</h4>
                                                    {project.min_investment >
                                                    0 ? (
                                                        <p>
                                                            {`${foundFirstCurrencySymbol(project.project_currency)}${formatAssetLabel(project.min_investment)} ${foundSecondCurrencySymbol(project.project_currency)}`}
                                                        </p>
                                                    ) : (
                                                        <p>*****</p>
                                                    )}
                                                </div>
                                                <div
                                                    className={
                                                        classes.projectsCardStat
                                                    }
                                                >
                                                    <h4>Deadline</h4>
                                                    <p>
                                                        {dateFormatter(
                                                            project.deadline,
                                                        ) == '1 January 1970'
                                                            ? '*'
                                                            : dateFormatter(
                                                                  project.deadline,
                                                              )}
                                                    </p>
                                                </div>
                                                <div
                                                    className={
                                                        classes.projectsCardStat
                                                    }
                                                >
                                                    <h4>Investors</h4>
                                                    <p>
                                                        {project.number_investors
                                                            ? project.number_investors
                                                            : '*'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div
                                                className={
                                                    classes.projectsCardLink
                                                }
                                            >
                                                <div
                                                    className={
                                                        classes.projectsCardLinkBtn
                                                    }
                                                    onClick={() =>
                                                        navigate(
                                                            `/projects/${project.slug}`,
                                                        )
                                                    }
                                                >
                                                    <p>View Details</p>
                                                    <svg
                                                        width="16"
                                                        height="17"
                                                        viewBox="0 0 16 17"
                                                        fill="none"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                    >
                                                        <path
                                                            d="M1 15.2758L15 1"
                                                            stroke="#D34329"
                                                            strokeWidth="2"
                                                            strokeMiterlimit="10"
                                                            strokeLinecap="round"
                                                        />
                                                        <path
                                                            d="M15 12.0761V1.1C15 1.04477 14.9553 1 14.9 1H4.0752"
                                                            stroke="#D34329"
                                                            strokeWidth="2"
                                                            strokeMiterlimit="10"
                                                            strokeLinecap="round"
                                                        />
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className={classes.linkToProjects}>
                                <button onClick={() => navigate('/projects')}>
                                    View All Projects
                                    <svg
                                        width="19"
                                        height="19"
                                        viewBox="0 0 19 19"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            d="M1.14307 17.4583L17.143 1.14307"
                                            stroke="white"
                                            strokeWidth="2.28571"
                                            strokeMiterlimit="10"
                                            strokeLinecap="round"
                                        />
                                        <path
                                            d="M17.1433 13.8014V1.25735C17.1433 1.19423 17.0921 1.14307 17.029 1.14307H4.65771"
                                            stroke="white"
                                            strokeWidth="2.28571"
                                            strokeMiterlimit="10"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </section>
                )}
                {team.length > 0 && (
                    <section className={classes.team}>
                        <div className="wrapper">
                            <div className={classes.teamHeader}>
                                <h2>Team</h2>
                                <p>
                                    The partner team comprises experienced
                                    professionals with expertise across multiple
                                    jurisdictions, contributing to governance,
                                    strategic direction, and day-to-day
                                    operational management. All information
                                    presented is based on publicly available
                                    sources.
                                </p>
                            </div>
                            <div className={classes.teamContainer}>
                                {team.map((employer) => (
                                    <div
                                        key={employer.$id}
                                        className={classes.employer}
                                    >
                                        <div className={classes.employerPhoto}>
                                            {employer.image_url && (
                                                <img
                                                    src={employer.image_url}
                                                    alt="photo"
                                                />
                                            )}
                                        </div>
                                        {employer.linkedin_url && (
                                            <div
                                                className={
                                                    classes.employerLinkedin
                                                }
                                            >
                                                <a
                                                    href={employer.linkedin_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <img
                                                        src={linkedinIcon}
                                                        alt="linkedin Icon"
                                                    />
                                                </a>
                                            </div>
                                        )}
                                        <div className={classes.employerName}>
                                            {employer.name}
                                        </div>
                                        <div
                                            className={classes.employerPosition}
                                        >
                                            {employer.position}
                                        </div>
                                        <div
                                            className={
                                                classes.employerDescription
                                            }
                                        >
                                            {employer.description}
                                        </div>
                                        <div
                                            className={classes.employerLocation}
                                        >
                                            <img
                                                src={locationMarkIcon}
                                                alt="location Mark Icon"
                                            />
                                            {employer.location}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}
                <div className={classes.platformFaq}>
                    <AssetsPageFaq pageName="platform" />
                </div>
                <ExternalLink
                    isOpen={isModalOpen}
                    url={targetUrl}
                    onClose={() => setIsModalOpen(false)}
                    onConfirm={handleConfirmTransition}
                />
            </main>
        </>
    );
};

export default OurPartnersPage;
