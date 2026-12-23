import { ChangeDetectionStrategy, Component, OnInit, HostListener } from '@angular/core';
import { SUPPORTED_KEYS } from '../../constants/supported-keys';
import { PlayService } from '../../service/play.service';
import { Element } from '../../model/element.model';
import { Direction } from '../../constants/direction';

const SWIPE_THRESHOLD_PX = 30;

/**
 * A component class responsible to create the game board on the page
 */
@Component({
  selector: 'app-canvas',
  templateUrl: './canvas.component.html',
  styleUrls: ['./canvas.component.css'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager
})
export class CanvasComponent implements OnInit {

  elements: Element[];
  isGameOver: boolean = false;
  score: number = -1;
  gameCompleted: boolean = false;
  private touchStart: { x: number, y: number } | null = null;

  constructor(private playService: PlayService) {
    this.elements = [];
  }

  ngOnInit(): void {
    this.elements = this.playService.elements;
    this.isGameOver = this.gameCompleted = false;
    this.playService.fillRandomValuesInElements();
    this.elements.map(element => element.success.subscribe(this.onSuccess));
  }

  /**
   * Handles keyboard and swipe events and performs the move on the canvas.
   * This fills random values in the empty elements.
   *
   * @param event The keyboard event.
   */
  @HostListener('window:keyup', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    const direction = SUPPORTED_KEYS[event.key];
    this.playGame(direction);
  }

  /**
   * Records where a touch gesture on the canvas starts.
   *
   * @param event The touch start event
   */
  handleTouchStart(event: TouchEvent) {
    const touch = event.changedTouches[0];
    this.touchStart = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  /**
   * Detects a swipe from the touch gesture on the canvas and performs the move.
   *
   * @param event The touch end event
   */
  handleTouchEnd(event: TouchEvent) {
    const touch = event.changedTouches[0];
    if (!this.touchStart || !touch) return;
    const dx = touch.clientX - this.touchStart.x;
    const dy = touch.clientY - this.touchStart.y;
    this.touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD_PX) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.playGame(dx > 0 ? Direction.Right : Direction.Left);
    } else {
      this.playGame(dy > 0 ? Direction.Down : Direction.Up);
    }
  }

  /**
   * When an element emits success, this handler will be called to update the status.
   */
  onSuccess = () => {
    this.gameCompleted = true;
    this.isGameOver = true;
  }

  private playGame(direction: Direction) {
    let moveSuccessful = false;
    if (this.isGameOver || direction === undefined) return;
    this.playService.move(direction)
      .subscribe((mergeScore: number) => {
        moveSuccessful = moveSuccessful || this.score < mergeScore;
      },
        console.error,
        () => {
          if (!this.isGameOver) {
            if (moveSuccessful) {
              this.playService.fillRandomValuesInElements(1);
            }
            this.score = this.playService.score;
            this.isGameOver = this.playService.isGameOver;
          }
        });
  }
}
