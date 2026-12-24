import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ArticleService } from '../../shared/services/articles.service';
import { ImportArticlesComponent } from './import-articles.component';

describe('ImportArticlesComponent', () => {
  let component: ImportArticlesComponent;
  let fixture: ComponentFixture<ImportArticlesComponent>;
  let articleService: jasmine.SpyObj<ArticleService>;

  beforeEach(async () => {
    articleService = jasmine.createSpyObj<ArticleService>('ArticleService', ['importEpubFromFile']);
    articleService.importEpubFromFile.and.returnValue(of());

    await TestBed.configureTestingModule({
      imports: [ImportArticlesComponent],
      providers: [provideRouter([]), { provide: ArticleService, useValue: articleService }]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ImportArticlesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should accept an epub dragged onto the drop area', () => {
    const dropArea: HTMLElement = fixture.nativeElement.querySelector('.file-drop-area');
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(['book'], 'book.epub', { type: 'application/epub+zip' }));
    const drag = (type: string) => new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer });

    // The browser only allows a drop if dragover was cancelled
    const dragover = drag('dragover');
    dropArea.dispatchEvent(dragover);
    expect(dragover.defaultPrevented).toBeTrue();
    expect(dropArea.classList).toContain('is-active');

    dropArea.dispatchEvent(drag('drop'));
    expect(articleService.importEpubFromFile).toHaveBeenCalledTimes(1);
    expect(dropArea.classList).not.toContain('is-active');
  });
});
