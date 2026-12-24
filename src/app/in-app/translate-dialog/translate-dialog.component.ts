import { Component, EventEmitter, Input, MissingTranslationStrategy, Output, 	SimpleChanges} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { WordsService } from '../../shared/services/words.service';
import { TranslationResult, UserWord } from '../../shared/models/word';
import { APP_CONSTANTS } from '../../shared/constants/app.constants';

@Component({
  selector: 'app-translate-dialog',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './translate-dialog.component.html',
  styleUrl: './translate-dialog.component.scss'
})
export class TranslateDialogComponent {

  @Output() closingEvent = new EventEmitter<boolean>();
  @Input() userWord: UserWord = {}
  @Input() translateText: string = "";
  @Input() translatedText: TranslationResult[] = [];

  constructor(
    private wordService: WordsService
    ){}

  error: any;
  translatedList: any[] = [];
  private readonly translationConfig = APP_CONSTANTS.translation;

	ngOnChanges(changes: SimpleChanges) {
    this.translatedList = [];
    if (changes.translatedText?.currentValue) {
        this.translatedList = [...new Set(changes.translatedText.currentValue.map((t: TranslationResult) => t.translation))];
    }
	}

  speakText(): void {
    if ('speechSynthesis' in window) {
      // SpeechSynthesisUtterance nesnesi oluşturuluyor
      const utterance = new SpeechSynthesisUtterance(this.translateText);
      // Opsiyonel: Seslendirmede kullanılacak dil ve sesi ayarlayabilirsiniz
      utterance.lang = this.translationConfig.defaultSpeechLanguage;
      // Metni seslendir
      window.speechSynthesis.speak(utterance);
    } else {
      alert('Sorry, your browser does not support text to voice conversion.');
    }
  }

  addWord(){
    // Nothing to save until the translation has arrived
    if (!this.translatedList.length) {
      return;
    }

    this.userWord.translations = this.translatedList
    console.log(this.userWord);
    this.wordService.postWord(this.userWord).subscribe({
      next: (response) => {
        console.log(response);
      },
      error: (err) => {
        //TO DO: SWITCH CASE ALL ERRORS
        this.error = err.detail;
        alert(this.error);
      }
    });
  }


  close() {
		this.closingEvent.emit(true);
    this.translateText = "";
    this.translatedText = [];
    this.translatedList = [];
	}
}
