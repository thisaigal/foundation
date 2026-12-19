import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { volunteerService } from '../../services/volunteerService';
import ProgrammeCard from '../../components/cards/ProgrammeCard';
import CampaignCard from '../../components/cards/CampaignCard';
import InstitutionCard from '../../components/cards/InstitutionCard';
import NewsCard from '../../components/cards/NewsCard';
import { DEFAULT_PARTNER_NETWORK, DEFAULT_VISION_MISSION, URGENT_DONATION_REQUIREMENTS } from '../../data/platformData';
import { sanitizeImageUrl, sanitizeNavigationLink, validateEmail } from '../../utils/security';

export default function Home() {
  const { programmes, institutions, campaigns, news, impactStats, stories, setSubscribers, homeBanner, bannerPosters, urgentDonations, visionMission, partnerNetwork } = useAuth();
  const visiblePartners = Array.isArray(partnerNetwork) ? partnerNetwork : DEFAULT_PARTNER_NETWORK;
  const vm = { ...DEFAULT_VISION_MISSION, ...(visionMission || {}) };
  const urgentNeeds = (urgentDonations && urgentDonations.length ? urgentDonations : URGENT_DONATION_REQUIREMENTS)
    .filter((need) => need.active !== false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subMessage, setSubMessage] = useState('');
  const [subError, setSubError] = useState('');
  const [savedPosterIds, setSavedPosterIds] = useState([]);

  const featuredCampaign = campaigns.find((c) => c.featured) || campaigns[0];
  const activePosters = [...(bannerPosters || [])]
    .filter((poster) => poster.active !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const fallbackPoster = featuredCampaign
    ? {
        id: `campaign-${featuredCampaign.id}`,
        eyebrow: 'Featured Initiative',
        title: featuredCampaign.title,
        description: featuredCampaign.summary,
        location: featuredCampaign.location || 'Villuppuram, Tamil Nadu',
        urgentNote: 'Help close the remaining goal',
        ctaText: 'Support Campaign',
        ctaLink: `/donate?campaign=${featuredCampaign.id}`,
        imageUrl: featuredCampaign.imageUrl
      }
    : null;
  const posterList = activePosters.length > 0 ? activePosters : (fallbackPoster ? [fallbackPoster] : []);

  const [activePosterIndex, setActivePosterIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState('next');
  const safePosterIndex = posterList.length > 0 ? activePosterIndex % posterList.length : 0;
  const activePoster = posterList[safePosterIndex] || null;
  const rotationMs = Math.max(1000, Number(homeBanner?.rotationSeconds || 3) * 1000);
  const autoRotate = homeBanner?.autoRotate !== false;

  useEffect(() => {
    if (!autoRotate || posterList.length < 2) return undefined;
    const timer = window.setTimeout(() => {
      setSlideDirection('next');
      setActivePosterIndex((index) => (index + 1) % posterList.length);
    }, rotationMs);
    return () => window.clearTimeout(timer);
  }, [activePosterIndex, posterList.length, rotationMs, autoRotate]);

  useEffect(() => {
    setActivePosterIndex((index) => Math.min(index, Math.max(posterList.length - 1, 0)));
  }, [posterList.length]);

  useEffect(() => {
    const sections = document.querySelectorAll('.reveal-section');
    if (!sections.length) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      sections.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -10px 0px' }
    );
    sections.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        observer.observe(el);
      }
    });
    const fallbackTimer = window.setTimeout(() => {
      sections.forEach((el) => el.classList.add('is-visible'));
    }, 900);
    return () => {
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [featuredCampaign?.id, institutions.length, programmes.length, stories.length, news.length]);

  const toggleSavePoster = (posterId) => {
    setSavedPosterIds((prev) => (
      prev.includes(posterId) ? prev.filter((id) => id !== posterId) : [...prev, posterId]
    ));
  };

  const goToPrevPoster = () => {
    if (posterList.length < 2) return;
    setSlideDirection('prev');
    setActivePosterIndex((index) => (index - 1 + posterList.length) % posterList.length);
  };

  const goToNextPoster = () => {
    if (posterList.length < 2) return;
    setSlideDirection('next');
    setActivePosterIndex((index) => (index + 1) % posterList.length);
  };

  const selectPoster = (index) => {
    setSlideDirection(index >= safePosterIndex ? 'next' : 'prev');
    setActivePosterIndex(index);
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setSubMessage('');
    setSubError('');
    if (!validateEmail(newsletterEmail)) {
      setSubError('Please enter a valid email address.');
      return;
    }
    try {
      await volunteerService.subscribeNewsletter(newsletterEmail.trim().toLowerCase());
      setSubscribers((prev) => [{ id: Date.now(), email: newsletterEmail.trim().toLowerCase(), active: true }, ...prev]);
      setSubMessage('Subscribed to monthly impact updates.');
      setNewsletterEmail('');
    } catch (err) {
      if (err?.response) {
        setSubError(err.response?.data?.message || 'Unable to subscribe with that email.');
        return;
      }
      if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true') {
        setSubscribers((prev) => [{ id: Date.now(), email: newsletterEmail.trim().toLowerCase(), active: true }, ...prev]);
        setSubMessage('Subscribed to monthly impact updates.');
        setNewsletterEmail('');
        return;
      }
      setSubError('Subscription service is currently unavailable. Please try again later.');
    }
  };

  return (
    <div>
      {/* 3. Large Hero Banner */}
      <section className="hero-banner">
        <div className="container hero-banner-content py-5">
          <div className="row g-4 g-lg-5 align-items-center">
            <div className="col-lg-7 hero-copy-col hero-copy-animate">
              <span className="hero-pill d-inline-block mb-3 px-3 py-2 small hero-stagger-1">
                {homeBanner.eyebrow || 'ThisaiGal Humanitarian Platform · Section 80G Trust'}
              </span>
              <h1 className="display-4 fw-bold mb-3 hero-stagger-2">
                {homeBanner.headline}
              </h1>
              <p className="lead text-white-50 mb-4 hero-stagger-3">
                {homeBanner.description}
              </p>
              <div className="d-flex flex-wrap gap-3 hero-cta-group hero-stagger-4">
                <Link to="/help-requests" className="btn btn-ngo-urgent btn-lg">
                  Help Someone
                </Link>
                <Link to="/request-assistance" className="btn btn-light btn-lg fw-semibold text-ngo-primary">
                  Request Assistance
                </Link>
                <Link to="/donate" className="btn btn-outline-light btn-lg">
                  Donate Now
                </Link>
              </div>
              <div className="d-flex flex-wrap gap-4 mt-4 hero-stagger-5">
                <span className="hero-trust">Verified programmes</span>
                <span className="hero-trust">Community-led change</span>
                <span className="hero-trust">Transparent impact</span>
              </div>
            </div>
            <div className="col-lg-5 hero-poster-col">
              {activePoster && (
                <div className="card border-0 rounded-4 overflow-hidden shadow-lg hero-poster-card">
                  <div className="position-relative hero-poster-media">
                    <img
                      key={activePoster.id}
                      src={sanitizeImageUrl(activePoster.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')}
                      alt={activePoster.title}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      className="w-100 hero-poster-image"
                    />
                    {posterList.length > 1 && autoRotate && (
                      <div className="hero-poster-progress" aria-hidden="true">
                        <span
                          key={`${activePoster.id}-${safePosterIndex}-${rotationMs}`}
                          className="hero-poster-progress-bar"
                          style={{ animationDuration: `${rotationMs}ms` }}
                        />
                      </div>
                    )}
                    {posterList.length > 1 && (
                      <span className="hero-poster-counter">
                        {safePosterIndex + 1} / {posterList.length}
                      </span>
                    )}
                    <button
                      type="button"
                      className={`btn btn-light rounded-circle position-absolute top-0 end-0 m-3 hero-poster-heart ${savedPosterIds.includes(activePoster.id) ? 'is-saved' : ''}`}
                      aria-label={savedPosterIds.includes(activePoster.id) ? 'Remove saved poster' : 'Save poster'}
                      aria-pressed={savedPosterIds.includes(activePoster.id)}
                      onClick={() => toggleSavePoster(activePoster.id)}
                    >
                      {savedPosterIds.includes(activePoster.id) ? '♥' : '♡'}
                    </button>
                  </div>
                  <div className="card-body d-flex flex-column hero-poster-body">
                    <div
                      key={activePoster.id}
                      className={`hero-poster-stage ${slideDirection === 'prev' ? 'slide-prev' : 'slide-next'}`}
                    >
                      <div className="section-eyebrow mb-1 text-truncate hero-poster-eyebrow">{activePoster.eyebrow || 'Featured Initiative'}</div>
                      <h3 className="fw-bold text-ngo-primary hero-poster-title">{activePoster.title}</h3>
                      <p className="small text-muted hero-poster-desc">{activePoster.description}</p>
                      <div className="small text-muted mb-1 text-truncate hero-poster-location">
                        {activePoster.location ? `⌖ ${activePoster.location}` : '\u00A0'}
                      </div>
                      <div className="urgent small fw-semibold mb-2 text-truncate hero-poster-urgent">
                        {activePoster.urgentNote || '\u00A0'}
                      </div>
                    </div>
                    <div className="mt-auto hero-poster-footer">
                      <Link to={sanitizeNavigationLink(activePoster.ctaLink, '/donate')} className="btn btn-ngo-teal w-100">
                        {activePoster.ctaText || 'Support Campaign'} &rarr;
                      </Link>
                      {posterList.length > 1 && (
                        <div className="hero-poster-controls d-flex align-items-center justify-content-center gap-2 mt-3">
                          <button
                            type="button"
                            className="hero-poster-arrow"
                            aria-label="Previous poster"
                            onClick={goToPrevPoster}
                          >
                            &lsaquo;
                          </button>
                          <div className="hero-poster-dots d-flex align-items-center gap-1" role="tablist" aria-label="Featured posters">
                            {posterList.map((poster, index) => (
                              <button
                                key={poster.id}
                                type="button"
                                role="tab"
                                aria-selected={index === safePosterIndex}
                                aria-label={`Show poster ${index + 1}: ${poster.title}`}
                                className={`hero-poster-dot ${index === safePosterIndex ? 'active' : ''}`}
                                onClick={() => selectPoster(index)}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            className="hero-poster-arrow"
                            aria-label="Next poster"
                            onClick={goToNextPoster}
                          >
                            &rsaquo;
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Organisation Introduction & 5. Vision and Mission */}
      <section className="py-5 bg-white reveal-section">
        <div className="container py-3">
          <div className="row g-4 align-items-center">
            <div className="col-lg-6">
              <span className="text-ngo-secondary fw-bold text-uppercase small">{vm.aboutEyebrow}</span>
              <h2 className="fw-bold text-ngo-primary mt-1 mb-3">
                {vm.aboutHeadline}
              </h2>
              <p className="text-muted">
                {vm.aboutDescription}
              </p>
              <div className="row g-3 mt-2">
                <div className="col-sm-6">
                  <div className="p-3 rounded bg-light border h-100">
                    <h6 className="fw-bold text-ngo-primary">{vm.visionTitle}</h6>
                    <p className="small text-muted mb-0">
                      {vm.homeVisionText || vm.visionStatement}
                    </p>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="p-3 rounded bg-light border h-100">
                    <h6 className="fw-bold text-ngo-secondary">{vm.missionTitle}</h6>
                    <p className="small text-muted mb-0">
                      {vm.homeMissionText || vm.missionStatement}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <img
                src={sanitizeImageUrl(vm.aboutImageUrl, '/images/thisaigal/thisaigal_women_rights_campaign.jpeg')}
                alt="Community outreach and advocacy"
                loading="lazy"
                decoding="async"
                className="img-fluid rounded-4 shadow"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Urgent Donation Requirements */}
      <section className="urgent-donations py-5 reveal-section">
        <div className="container py-3">
          <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-3">
            <div>
              <span className="text-ngo-secondary fw-bold text-uppercase small">Give where it matters now</span>
              <h2 className="fw-bold text-ngo-primary mb-1">Urgent Donation Requirements</h2>
              <p className="text-muted mb-0">Your support can meet a specific need today.</p>
            </div>
            <Link to="/donate" className="btn btn-outline-primary btn-sm">View Donation Options &rarr;</Link>
          </div>
          <div className="row g-4">
            {urgentNeeds.map((need) => {
              const goal = Math.max(1, Number(need.goalAmount || 1));
              const raised = Number(need.raisedAmount || 0);
              const progress = Math.min(100, Math.round((raised / goal) * 100));
              return <div key={need.id} className="col-md-6 col-xl-4">
                <article className="card urgent-donation-card h-100 overflow-hidden">
                  <div className="position-relative">
                    <img
                      src={sanitizeImageUrl(need.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')}
                      alt={need.title}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="urgent-donation-badge">{need.eyebrow || 'Urgent need'}</span>
                  </div>
                  <div className="card-body p-4 d-flex flex-column">
                    <h5 className="fw-bold text-ngo-primary">{need.title}</h5>
                    <p className="small text-muted flex-grow-1">{need.summary}</p>
                    <div className="d-flex justify-content-between small mb-2"><span>Raised <strong>₹{raised.toLocaleString('en-IN')}</strong></span><span>Goal <strong>₹{Number(need.goalAmount || 0).toLocaleString('en-IN')}</strong></span></div>
                    <div className="progress mb-3" role="progressbar" aria-label={`${progress}% funded`} aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><div className="progress-bar" style={{ width: `${progress}%` }} /></div>
                    <Link to={sanitizeNavigationLink(need.link, '/donate')} className="btn btn-ngo-teal w-100">Donate to this need &rarr;</Link>
                  </div>
                </article>
              </div>;
            })}
          </div>
        </div>
      </section>

      {/* 7. Our Work Programme Cards */}
      <section className="py-5 bg-light reveal-section">
        <div className="container py-3">
          <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-2">
            <div>
              <span className="text-ngo-secondary fw-bold text-uppercase small">Our Work</span>
              <h2 className="fw-bold text-ngo-primary mb-0">Core Humanitarian Programmes</h2>
            </div>
            <Link to="/programmes" className="btn btn-outline-primary btn-sm">
              View All {programmes.length} Programmes &rarr;
            </Link>
          </div>
          <div className="row g-4">
            {programmes.slice(0, 6).map((p) => (
              <div key={p.id} className="col-md-6 col-lg-4">
                <ProgrammeCard programme={p} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Featured Campaign */}
      {featuredCampaign && (
        <section className="py-5 bg-white reveal-section">
          <div className="container py-3">
            <div className="featured-campaign-panel row g-0 align-items-stretch overflow-hidden">
              <div className="col-lg-5">
                <img
                  src={featuredCampaign.imageUrl}
                  alt={featuredCampaign.title}
                  loading="lazy"
                  decoding="async"
                  className="w-100 h-100 object-fit-cover"
                  style={{ minHeight: '360px' }}
                />
              </div>
              <div className="col-lg-7 p-4 p-lg-5 d-flex flex-column justify-content-center">
                <span className="section-eyebrow mb-2">Featured campaign · {featuredCampaign.programme}</span>
                <h2 className="fw-bold text-ngo-primary">{featuredCampaign.title}</h2>
                <p className="text-muted mb-4">{featuredCampaign.summary}</p>
                <div className="campaign-metrics row g-2 p-3 mb-4 text-center"><div className="col-4"><span>Goal</span><strong>₹{Number(featuredCampaign.goalAmount).toLocaleString('en-IN')}</strong></div><div className="col-4"><span>Raised</span><strong>₹{Number(featuredCampaign.raisedAmount).toLocaleString('en-IN')}</strong></div><div className="col-4"><span>Remaining</span><strong className="urgent">₹{Math.max(0, Number(featuredCampaign.goalAmount) - Number(featuredCampaign.raisedAmount)).toLocaleString('en-IN')}</strong></div></div>
                <div className="d-flex flex-wrap gap-2"><Link to={`/campaigns/${featuredCampaign.slug}`} className="btn btn-ngo-primary">View campaign</Link><Link to={`/donate?campaign=${featuredCampaign.id}`} className="btn btn-outline-primary">Donate to this campaign</Link></div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 8. Our Institutions */}
      <section className="py-5 bg-light reveal-section">
        <div className="container py-3">
          <div className="text-center mb-4">
            <span className="text-ngo-secondary fw-bold text-uppercase small">Specialised Centres</span>
            <h2 className="fw-bold text-ngo-primary">Our Institutions</h2>
          </div>
          <div className="row g-4">
            {institutions.map((inst) => (
              <div key={inst.id} className="col-md-6 col-lg-3">
                <InstitutionCard institution={inst} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Impact Statistics */}
      <section className="py-5 bg-ngo-primary text-white reveal-section">
        <div className="container py-3">
          <div className="row g-4 text-center">
            {impactStats.map((st) => (
              <div key={st.metricKey} className="col-6 col-lg-3">
                <div className="display-5 fw-bold">{Number(st.metricValue).toLocaleString('en-IN')}{st.displaySuffix}</div>
                <div className="text-white-50">{st.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Success Stories */}
      <section className="py-5 bg-white reveal-section">
        <div className="container py-3">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <span className="text-ngo-secondary fw-bold text-uppercase small">Real Outcomes</span>
              <h2 className="fw-bold text-ngo-primary mb-0">Success Stories</h2>
            </div>
            <Link to="/impact/stories" className="btn btn-outline-primary btn-sm">All Stories &rarr;</Link>
          </div>
          <div className="row g-4">
            {stories.filter((st) => st.published !== false).map((st) => (
              <div key={st.id} className="col-md-6">
                <div className="card ngo-card h-100 p-4">
                  <span className="badge bg-light text-ngo-secondary border align-self-start mb-2">{st.location}</span>
                  <h5 className="fw-bold text-ngo-primary">{st.title}</h5>
                  <p className="text-muted mb-0">{st.summary}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Latest News */}
      <section className="py-5 bg-light reveal-section">
        <div className="container py-3">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <span className="text-ngo-secondary fw-bold text-uppercase small">News &amp; Media</span>
              <h2 className="fw-bold text-ngo-primary mb-0">Latest News &amp; Events</h2>
            </div>
            <Link to="/news" className="btn btn-outline-primary btn-sm">All News &rarr;</Link>
          </div>
          <div className="row g-4">
            {news.map((item) => (
              <div key={item.id} className="col-md-4">
                <NewsCard item={item} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. Partner Organisations */}
      <section className="py-5 bg-white border-top">
        <div className="container text-center">
          <span className="text-ngo-secondary fw-bold text-uppercase small">Collaborations</span>
          <h3 className="fw-bold text-ngo-primary mb-4">Partner &amp; Institutional Network</h3>
          <div className="row g-3 justify-content-center">
            {visiblePartners.map((partner) => {
              const cardInner = (
                <div className="p-3 border rounded bg-light h-100 d-flex flex-column justify-content-center">
                  <div className="fw-semibold small text-ngo-primary">{partner.name}</div>
                  {partner.category && (
                    <div className="text-muted mt-1" style={{ fontSize: '0.75rem' }}>{partner.category}</div>
                  )}
                </div>
              );
              const safeUrl = partner.url ? sanitizeNavigationLink(partner.url, '') : '';
              return (
                <div key={partner.id || partner.name} className="col-6 col-md-3">
                  {safeUrl ? (
                    safeUrl.startsWith('http')
                      ? <a href={safeUrl} target="_blank" rel="noreferrer" className="text-decoration-none d-block h-100">{cardInner}</a>
                      : <Link to={safeUrl} className="text-decoration-none d-block h-100">{cardInner}</Link>
                  ) : cardInner}
                </div>
              );
            })}
            {visiblePartners.length === 0 && (
              <div className="col-12 text-muted small">Partner network updates will appear here soon.</div>
            )}
          </div>
        </div>
      </section>

      {/* 13. Volunteer Call to Action & 14. Newsletter Subscription */}
      <section className="py-5 bg-light">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-6">
              <div className="card ngo-card p-4 h-100 bg-ngo-secondary text-white">
                <h3 className="fw-bold">Become a Volunteer</h3>
                <p className="text-white-50">
                  Join field drives, educational mentoring, medical camps, or environmental conservation.
                </p>
                <Link to="/get-involved/volunteer" className="btn btn-volunteer-cta fw-semibold align-self-start">
                  Apply to Volunteer &rarr;
                </Link>
              </div>
            </div>
            <div className="col-lg-6">
              <form className="card ngo-card p-4 h-100" onSubmit={handleSubscribe}>
                <h3 className="fw-bold text-ngo-primary">Subscribe to Our Newsletter</h3>
                <p className="text-muted small">Receive verified campaign updates and annual impact reports.</p>
                {subError && <div className="alert alert-danger py-2 small">{subError}</div>}
                {subMessage && <div className="alert alert-success py-2 small">{subMessage}</div>}
                <div className="input-group">
                  <input
                    type="email"
                    className="form-control"
                    placeholder="Enter your email address"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                  />
                  <button className="btn btn-ngo-primary" type="submit">Subscribe</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
