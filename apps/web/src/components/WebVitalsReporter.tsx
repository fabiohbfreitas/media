'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import { type Metric, onCLS, onFCP, onINP, onLCP, onTTFB } from 'web-vitals';

function reportMetric(metric: Metric) {
  Sentry.addBreadcrumb({
    category: 'web-vitals',
    message: `${metric.name}: ${Math.round(metric.value)} (${metric.rating})`,
    level: 'info',
    data: {
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
    },
  });
}

export function WebVitalsReporter() {
  useEffect(() => {
    onCLS(reportMetric);
    onFCP(reportMetric);
    onINP(reportMetric);
    onLCP(reportMetric);
    onTTFB(reportMetric);
  }, []);

  return null;
}
