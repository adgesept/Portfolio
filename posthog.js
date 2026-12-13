/* PostHog Web SDK bootstrap from the project installation snippet. */
!function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="Fd Ld Nd jd zd Wd init Cv Tv mv bv Av Th $v Rv vv Nv jv qv Bv zv Hv capture qu getExtension Mv ko Sv xv calculateEventProperties Gv Jv register register_once register_for_session unregister unregister_for_session Kv pv Zv getFeatureFlag getFeatureFlagPayload getFeatureFlagResult getAllFeatureFlags isFeatureEnabled reloadFeatureFlags updateFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSurveysLoaded onSessionId getSurveys getActiveMatchingSurveys onActiveMatchingSurveysChanged renderSurvey displaySurvey cancelPendingSurvey canRenderSurvey canRenderSurveyAsync gv Yv identify setPersonProperties unsetPersonProperties group resetGroups setPersonPropertiesForFlags setGroupPropertiesForFlags reset Xv shutdown setIdentity clearIdentity get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException addExceptionStep captureLog startExceptionAutocapture stopExceptionAutocapture loadToolbar get_property getSessionProperty Wv Fv createPersonProfile setInternalOrTestUser Vv Qd Gd opt_in_capturing opt_out_capturing Jd has_opted_in_capturing has_opted_out_capturing get_explicit_consent_status is_capturing clear_opt_in_out_capturing tf Ov debug Mh ul getPageViewId captureTraceFeedback captureTraceMetric uv".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

posthog.init('phc_twKfQMcP7kMqb2syerav2VyCjPytFjmsqHRfCnJGUzPj', {
  api_host: 'https://us.i.posthog.com',
  defaults: '2026-08-30',
  person_profiles: 'identified_only',
  enable_recording_console_log: false,
  capture_performance: false,
  session_recording: {
    maskAllInputs: true,
    recordHeaders: false,
    recordBody: false,
  },
});
