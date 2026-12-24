import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../shared/services/auth.service';
import { Router, RouterLink } from '@angular/router';
@Component({
  selector: 'app-verification',
  standalone: true,
  imports: [],
  templateUrl: './verification.component.html',
  styleUrl: './verification.component.scss'
})
export class VerificationComponent {
  verifyId: any = ""
  error: string = "";
  loading: boolean = false;

  constructor(
		private route: ActivatedRoute,
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: object
	) { }


   ngOnInit(): void {
     this.loading = true;

     // Verify only in the browser. With SSR this also runs on the server, which would
     // use up the code and make the browser's own request fail.
     if (!isPlatformBrowser(this.platformId)) {
       return;
     }

     this.route.params.subscribe(params => {
       this.verifyId = params['verifyId'];
       this.authService.verify(this.verifyId).subscribe({
         next: (response) => {
           this.router.navigate(['/app'])
           this.loading = false;
         },
         error: (err) => {
           this.error = typeof err === 'string' ? err : (err?.detail || 'Verification failed');
           this.loading = false;
           console.error('Verification error:', this.error);
         }
       })
     });
   }

}
