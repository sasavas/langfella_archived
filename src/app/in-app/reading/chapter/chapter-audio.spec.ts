import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';

import { ChapterComponent } from './chapter.component';
import { TranslationService } from '../../../shared/services/translations.service';

describe('ChapterComponent audio', () => {
  let fixture: ComponentFixture<ChapterComponent>;
  let component: ChapterComponent;
  let queue: SpeechSynthesisUtterance[];
  let spoken: string[];
  let paused: boolean;

  // Finishes the current sentence, like the browser does when it has been read out
  const endSentence = () => queue.shift()?.onend?.({} as SpeechSynthesisEvent);
  const buttonText = () => fixture.nativeElement.querySelector('button').textContent;

  beforeEach(() => {
    queue = [];
    spoken = [];
    paused = false;

    // Same rules as the browser: nothing in the queue is read out while it's paused
    spyOn(window.speechSynthesis, 'speak').and.callFake((utterance) => {
      queue.push(utterance);
      if (!paused && queue.length === 1) {
        spoken.push(utterance.text);
      }
    });
    spyOn(window.speechSynthesis, 'pause').and.callFake(() => { paused = true; });
    spyOn(window.speechSynthesis, 'cancel').and.callFake(() => {
      // Worst case: the browser reports a cancelled sentence as finished
      const cancelled = queue;
      queue = [];
      cancelled.forEach((utterance) => utterance.onend?.({} as SpeechSynthesisEvent));
    });

    TestBed.configureTestingModule({
      imports: [ChapterComponent],
      providers: [{ provide: TranslationService, useValue: {} }],
    });
    fixture = TestBed.createComponent(ChapterComponent);
    component = fixture.componentInstance;
    component.chapterData = {
      title: 'Chapter',
      contents: [{ tag: 'p', content: 'One. Two.' }, { tag: 'p', content: 'Three.' }],
    };
    fixture.detectChanges();
  });

  it('should read the whole chapter and then offer to start again', fakeAsync(() => {
    component.speakText();
    expect(buttonText()).toContain('Stop audio');

    for (let i = 0; i < 3; i++) {
      endSentence();
      tick(500);
    }

    expect(spoken).toEqual(['One.', 'Two.', 'Three.']);
    expect(component.playingAudio).toBeFalse();
    expect(buttonText()).toContain('Start audio');
  }));

  it('should read the chapter again when started after a stop', fakeAsync(() => {
    component.speakText();
    component.stopSpeakText();
    component.speakText();

    expect(spoken).toEqual(['One.', 'One.']);
    component.stopSpeakText();
    tick(1000);
  }));

  it('should stay stopped when stopped during or between sentences', fakeAsync(() => {
    component.speakText();
    component.stopSpeakText();
    tick(1000);
    expect(spoken).toEqual(['One.']);

    component.speakText();
    endSentence();
    tick(100);
    component.stopSpeakText();
    tick(1000);
    expect(spoken).toEqual(['One.', 'One.']);
    expect(component.playingAudio).toBeFalse();
  }));

  it('should not go on to the next paragraph when stopped at the end of one', fakeAsync(() => {
    component.speakText();
    endSentence();
    tick(500);
    endSentence(); // "Two." is the last sentence of the first paragraph
    tick(100);
    component.stopSpeakText();
    tick(1000);
    fixture.detectChanges();

    expect(component.playingAudio).toBeFalse();
    expect(buttonText()).toContain('Start audio');
    expect(component.currentSectionIndex).toBe(0);
  }));

  it('should not keep reading after leaving the chapter', fakeAsync(() => {
    component.speakText();
    endSentence();
    tick(100);
    fixture.destroy();
    tick(1000);

    expect(spoken).toEqual(['One.']);
  }));
});
