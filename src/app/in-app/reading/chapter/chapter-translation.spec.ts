import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';

import { ChapterComponent } from './chapter.component';
import { TranslationResult } from '../../../shared/models/word';
import { TranslationService } from '../../../shared/services/translations.service';
import { WordsService } from '../../../shared/services/words.service';

describe('ChapterComponent translation', () => {
  let fixture: ComponentFixture<ChapterComponent>;
  let component: ChapterComponent;
  let wordsService: jasmine.SpyObj<WordsService>;
  let responses: Subject<TranslationResult[]>[];

  const create = (os: string) => {
    fixture = TestBed.createComponent(ChapterComponent);
    component = fixture.componentInstance;
    spyOn(component, 'getOS').and.callFake(() => (component.OS = os));
    component.sourceLanguage = 'en';
    component.chapterData = { title: 'Chapter', contents: [{ tag: 'p', content: 'hello world' }] };
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  };

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const select = (word: string) => {
    const text = fixture.nativeElement.querySelector('.lang-cont').firstChild as Text;
    const start = text.data.indexOf(word);
    window.getSelection()?.setBaseAndExtent(text, start, text, start + word.length);
  };

  const clickWord = (word: string) => {
    select(word);
    component.getClickedWord(new MouseEvent('click'));
    fixture.detectChanges();
  };

  const respond = (index: number, translation: string) => {
    responses[index].next([{ translatorName: 'test', translation }]);
    fixture.detectChanges();
  };

  const dialogText = () => fixture.nativeElement.querySelector('app-translate-dialog')?.textContent;
  const addToWords = () => fixture.nativeElement.querySelector('.add_icon').click();

  beforeEach(() => {
    responses = [];
    wordsService = jasmine.createSpyObj<WordsService>('WordsService', ['postWord']);
    wordsService.postWord.and.returnValue(of({}));

    TestBed.configureTestingModule({
      imports: [ChapterComponent],
      providers: [
        { provide: WordsService, useValue: wordsService },
        {
          provide: TranslationService,
          useValue: {
            getTranslation: () => {
              const response = new Subject<TranslationResult[]>();
              responses.push(response);
              return response;
            },
          },
        },
      ],
    });
  });

  afterEach(() => {
    window.getSelection()?.removeAllRanges();
    fixture.destroy();
  });

  it('should save the selected word on Android when the response arrives after the selection is cleared', async () => {
    create('Android');
    select('hello');
    await wait(50); // selectionchange is async
    fixture.detectChanges();
    expect(component.translation).toBe('hello');

    component.translateForAndroid();
    await wait(200); // the selection is cleared after 100ms
    expect(component.translation).toBeNull();
    respond(0, 'merhaba');
    addToWords();

    expect(wordsService.postWord).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({ text: 'hello', exampleSentence: 'hello', translations: ['merhaba'] })
    );
  });

  it('should save the clicked word on desktop', () => {
    create('Windows');
    clickWord('hello');
    respond(0, 'merhaba');
    addToWords();

    expect(wordsService.postWord).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({ text: 'hello', exampleSentence: 'hello', translations: ['merhaba'] })
    );
  });

  it('should not show a late translation under the next word', () => {
    create('Windows');
    clickWord('hello');
    component.closeTranslate();
    fixture.detectChanges();
    clickWord('world');

    respond(0, 'merhaba');
    expect(dialogText()).toContain('world');
    expect(dialogText()).not.toContain('merhaba');

    respond(1, 'dünya');
    expect(dialogText()).toContain('dünya');
    expect(component.userWord.text).toBe('world');
  });

  it('should not save anything until the translation has arrived', () => {
    create('Windows');
    clickWord('hello');
    addToWords();
    expect(wordsService.postWord).not.toHaveBeenCalled();

    // the next word is picked without closing the dialog
    respond(0, 'merhaba');
    clickWord('world');
    addToWords();
    expect(wordsService.postWord).not.toHaveBeenCalled();
  });

  it('should not save a word without translations', () => {
    create('Windows');
    clickWord('hello');
    responses[0].next([]);
    fixture.detectChanges();
    addToWords();

    expect(wordsService.postWord).not.toHaveBeenCalled();
  });
});
