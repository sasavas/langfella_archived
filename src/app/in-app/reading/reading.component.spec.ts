import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';

import { ArticleService } from '../../shared/services/articles.service';
import { Content, DetailedArticle } from '../../shared/models/articles';
import { ReadingComponent } from './reading.component';

describe('ReadingComponent', () => {
  const create = (article: Observable<DetailedArticle>) => {
    TestBed.configureTestingModule({
      imports: [ReadingComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { params: of({ articleId: '1' }) } },
        { provide: ArticleService, useValue: { getArticle: () => article } }
      ]
    });

    const fixture = TestBed.createComponent(ReadingComponent);
    fixture.detectChanges();
    return fixture;
  };

  const previews = (contents: Content[]) => {
    const fixture = create(of({ title: 'Book', chapters: [{ title: 'Chapter', contents }] }));
    const paragraphs: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.chapter p'));
    return paragraphs.map((paragraph) => paragraph.textContent?.trim());
  };

  it('should create', () => {
    expect(create(of({})).componentInstance).toBeTruthy();
  });

  it('should preview the first two paragraphs once', () => {
    expect(previews([{ content: 'One.' }, { content: 'Two.' }, { content: 'Three.' }])).toEqual(['One. Two.']);
  });

  it('should preview a single paragraph', () => {
    expect(previews([{ content: 'One.' }])).toEqual(['One.']);
  });

  it('should show a chapter without contents', () => {
    expect(previews([])).toEqual([]);
  });

  it('should show an error instead of loading forever when the article cannot be loaded', () => {
    const fixture = create(throwError(() => new Error('404')));

    expect(fixture.nativeElement.querySelector('app-loading')).toBeNull();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain("couldn't be loaded");
  });

  it('should clear the error when another article is opened', () => {
    const params = new BehaviorSubject({ articleId: '1' });
    const getArticle = (id: string) => id === '1' ? throwError(() => new Error('404')) : of({ title: 'Book' });
    TestBed.configureTestingModule({
      imports: [ReadingComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { params } },
        { provide: ArticleService, useValue: { getArticle } }
      ]
    });
    const fixture = TestBed.createComponent(ReadingComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();

    params.next({ articleId: '2' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Book');
  });
});
