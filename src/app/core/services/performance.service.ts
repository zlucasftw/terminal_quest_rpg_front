import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PerformanceService {
  private performanceObserver?: PerformanceObserver;
  private metrics: Map<string, number> = new Map();

  constructor() {
    this.initializePerformanceMonitoring();
  }

  private initializePerformanceMonitoring(): void {
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      this.performanceObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          this.processPerformanceEntry(entry);
        }
      });

      // Observe navigation, resource, and measure entries
      this.performanceObserver.observe({ 
        entryTypes: ['navigation', 'resource', 'measure', 'paint'] 
      });
    }
  }

  private processPerformanceEntry(entry: PerformanceEntry): void {
    switch (entry.entryType) {
      case 'navigation':
        this.processNavigationEntry(entry as PerformanceNavigationTiming);
        break;
      case 'resource':
        this.processResourceEntry(entry as PerformanceResourceTiming);
        break;
      case 'paint':
        this.processPaintEntry(entry as PerformancePaintTiming);
        break;
      case 'measure':
        this.metrics.set(entry.name, entry.duration);
        break;
    }
  }

  private processNavigationEntry(entry: PerformanceNavigationTiming): void {
    this.metrics.set('dom-content-loaded', entry.domContentLoadedEventEnd - entry.domContentLoadedEventStart);
    this.metrics.set('load-complete', entry.loadEventEnd - entry.loadEventStart);
    this.metrics.set('dns-lookup', entry.domainLookupEnd - entry.domainLookupStart);
    this.metrics.set('tcp-connection', entry.connectEnd - entry.connectStart);
    this.metrics.set('server-response', entry.responseEnd - entry.requestStart);
  }

  private processResourceEntry(entry: PerformanceResourceTiming): void {
    if (entry.name.includes('api') || entry.name.includes('localhost:8000')) {
      this.metrics.set(`api-${entry.name.split('/').pop()}`, entry.duration);
    }
  }

  private processPaintEntry(entry: PerformancePaintTiming): void {
    this.metrics.set(entry.name, entry.startTime);
  }

  public measureOperation<T>(name: string, operation: () => T): T {
    const startTime = performance.now();
    const result = operation();
    const endTime = performance.now();
    
    this.metrics.set(name, endTime - startTime);
    performance.mark(`${name}-start`);
    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);
    
    return result;
  }

  public async measureAsyncOperation<T>(name: string, operation: () => Promise<T>): Promise<T> {
    const startTime = performance.now();
    const result = await operation();
    const endTime = performance.now();
    
    this.metrics.set(name, endTime - startTime);
    performance.mark(`${name}-start`);
    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);
    
    return result;
  }

  public getMetrics(): Map<string, number> {
    return new Map(this.metrics);
  }

  public getMetric(name: string): number | undefined {
    return this.metrics.get(name);
  }

  public clearMetrics(): void {
    this.metrics.clear();
    if (typeof performance !== 'undefined') {
      performance.clearMarks();
      performance.clearMeasures();
    }
  }

  public logPerformanceReport(): void {
    if (this.metrics.size === 0) {
      console.log('No performance metrics available');
      return;
    }

    console.group('🚀 Performance Report');
    
    // Core Web Vitals
    const fcp = this.metrics.get('first-contentful-paint');
    const lcp = this.metrics.get('largest-contentful-paint');
    
    if (fcp) console.log(`First Contentful Paint: ${fcp.toFixed(2)}ms`);
    if (lcp) console.log(`Largest Contentful Paint: ${lcp.toFixed(2)}ms`);
    
    // Navigation metrics
    const domContentLoaded = this.metrics.get('dom-content-loaded');
    const loadComplete = this.metrics.get('load-complete');
    
    if (domContentLoaded) console.log(`DOM Content Loaded: ${domContentLoaded.toFixed(2)}ms`);
    if (loadComplete) console.log(`Load Complete: ${loadComplete.toFixed(2)}ms`);
    
    // API metrics
    const apiMetrics = Array.from(this.metrics.entries())
      .filter(([key]) => key.startsWith('api-'));
    
    if (apiMetrics.length > 0) {
      console.group('API Performance');
      apiMetrics.forEach(([key, value]) => {
        console.log(`${key}: ${value.toFixed(2)}ms`);
      });
      console.groupEnd();
    }
    
    console.groupEnd();
  }

  public getPerformanceScore(): number {
    const fcp = this.metrics.get('first-contentful-paint') || 0;
    const lcp = this.metrics.get('largest-contentful-paint') || 0;
    const domContentLoaded = this.metrics.get('dom-content-loaded') || 0;
    
    // Simple scoring algorithm (0-100)
    let score = 100;
    
    // Penalize slow FCP (> 2s)
    if (fcp > 2000) score -= 20;
    else if (fcp > 1000) score -= 10;
    
    // Penalize slow LCP (> 4s)
    if (lcp > 4000) score -= 30;
    else if (lcp > 2500) score -= 15;
    
    // Penalize slow DOM loading (> 1s)
    if (domContentLoaded > 1000) score -= 15;
    else if (domContentLoaded > 500) score -= 5;
    
    return Math.max(0, score);
  }

  public destroy(): void {
    if (this.performanceObserver) {
      this.performanceObserver.disconnect();
    }
    this.clearMetrics();
  }
}