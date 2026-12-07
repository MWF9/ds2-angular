import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App shell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows a navigation link for every DS1 resource', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('.navbar-nav a'),
    ).map((a) => a.getAttribute('href'));

    expect(links).toEqual([
      '/dashboard',
      '/categories',
      '/suppliers',
      '/products',
      '/customers',
      '/orders',
      '/stock-movements',
    ]);
  });
});
