#!/bin/sh

# Interactive TUI CV viewer for brsh

mkdir -p /tmp
CACHE_DIR="/tmp/cv_tui_cache"
mkdir -p "$CACHE_DIR"

NUM_SECTIONS=9
SEC_NAME=""
SEC_FILE=""
REP_OUT=""
TAB_HITBOXES=""
PDF_BTN_S=0
PDF_BTN_E=0
STATUS_MSG=""

set_sec_name() {
  case "$1" in
    1) SEC_NAME="Intro" ;;
    2) SEC_NAME="Patterns" ;;
    3) SEC_NAME="Attest" ;;
    4) SEC_NAME="Snyk" ;;
    5) SEC_NAME="Brandwatch" ;;
    6) SEC_NAME="RTO" ;;
    7) SEC_NAME="Freelance" ;;
    8) SEC_NAME="Noonan" ;;
    9) SEC_NAME="About Me" ;;
    *) SEC_NAME="" ;;
  esac
}

set_sec_file() {
  case "$1" in
    3) SEC_FILE="/work/cv/employment/01-attest.md" ;;
    4) SEC_FILE="/work/cv/employment/05-snyk.md" ;;
    5) SEC_FILE="/work/cv/employment/10-brandwatch.md" ;;
    6) SEC_FILE="/work/cv/employment/20-rto.md" ;;
    7) SEC_FILE="/work/cv/employment/30-freelance.md" ;;
    8) SEC_FILE="/work/cv/employment/40-noonan.md" ;;
    *) SEC_FILE="" ;;
  esac
}

repeat_char() {
  local ch="$1"
  local count="$2"
  REP_OUT=""
  local chunk="$ch$ch$ch$ch$ch$ch$ch$ch"
  while [ "$count" -ge 8 ]; do
    REP_OUT="${REP_OUT}${chunk}"
    count=$((count - 8))
  done
  while [ "$count" -gt 0 ]; do
    REP_OUT="${REP_OUT}${ch}"
    count=$((count - 1))
  done
}

CV_VER=$(cat /work/cv/version)
CV_UPD=$(cat /work/cv/updated)

render_section() {
  local idx="$1"
  local cols="$2"
  local f="$CACHE_DIR/sec_${idx}_${cols}.txt"
  if [ ! -f "$f" ]; then
    case "$idx" in
      1)
        printf "\e[2mCV Version %s | Updated %s\e[0m\n\n" "$CV_VER" "$CV_UPD" > "$f"
        md /work/cv/title.md >> "$f"
        md /work/cv/contact.md >> "$f"
        echo "" >> "$f"
        imageviewer /work/cv/profile.jpg 36 >> "$f"
        echo "" >> "$f"
        ;;
      2)
        md /work/cv/info.md > "$f"
        ;;
      3|4|5|6|7|8)
        set_sec_file "$idx"
        md "$SEC_FILE" > "$f"
        ;;
      9)
        md /work/cv/other.md > "$f"
        echo "" >> "$f"
        md /work/cv/references.md >> "$f"
        echo "" >> "$f"
        md /work/cv/footer.md >> "$f"
        md /work/cv/download.md >> "$f"
        ;;
    esac
  fi
}

render_tabs() {
  local cur="$1"
  local max_vis="$2"
  local cols="$3"

  local start="$cur"
  local end="$cur"
  set_sec_name "$cur"
  local name_len=${#SEC_NAME}
  local used=$((name_len + 5))

  while true; do
    local added=0
    if [ "$start" -gt 1 ]; then
      local prev=$((start - 1))
      set_sec_name "$prev"
      local p_len=${#SEC_NAME}
      local pw=$((p_len + 5))
      if [ $((used + pw + 4)) -le "$cols" ]; then
        start="$prev"
        used=$((used + pw))
        added=1
      fi
    fi
    if [ "$end" -lt "$NUM_SECTIONS" ]; then
      local nxt=$((end + 1))
      set_sec_name "$nxt"
      local n_len=${#SEC_NAME}
      local nw=$((n_len + 5))
      if [ $((used + nw + 4)) -le "$cols" ]; then
        end="$nxt"
        used=$((used + nw))
        added=1
      fi
    fi
    if [ "$added" -eq 0 ]; then
      break
    fi
  done

  local tab_str=""
  local col_pos=1
  TAB_HITBOXES=""

  if [ "$start" -gt 1 ]; then
    tab_str="\e[1;38;2;0;192;255m<\e[0m "
    TAB_HITBOXES="prev:1:2 "
    col_pos=3
  else
    tab_str=" "
    col_pos=2
  fi

  local i="$start"
  while [ "$i" -le "$end" ]; do
    set_sec_name "$i"
    local nlen=${#SEC_NAME}
    local tab_w=$((nlen + 4))
    local tab_end=$((col_pos + tab_w - 1))
    TAB_HITBOXES="${TAB_HITBOXES}${i}:${col_pos}:${tab_end} "

    if [ "$i" -eq "$cur" ]; then
      tab_str="${tab_str}\e[1;48;2;0;192;255;38;2;10;10;10m ${i}:${SEC_NAME} \e[0m "
    elif [ "$i" -le "$max_vis" ]; then
      tab_str="${tab_str}\e[38;2;200;200;200m[${i}:${SEC_NAME}]\e[0m "
    else
      tab_str="${tab_str}\e[2m ${i}:${SEC_NAME} \e[0m "
    fi
    col_pos=$((tab_end + 2))
    i=$((i + 1))
  done

  if [ "$end" -lt "$NUM_SECTIONS" ]; then
    tab_str="${tab_str}\e[1;38;2;0;192;255m>\e[0m"
    TAB_HITBOXES="${TAB_HITBOXES}next:${col_pos}:$((col_pos + 1))"
  fi
  printf "\e[2;1H${tab_str}"
}

handle_tab_click() {
  local click_col="$1"
  for box in $TAB_HITBOXES; do
    local tid ts te
    tid=$(printf "%s" "$box" | sed 's/^\([^:]*\):.*/\1/')
    ts=$(printf "%s" "$box" | sed 's/^[^:]*:\([^:]*\):.*/\1/')
    te=$(printf "%s" "$box" | sed 's/^[^:]*:[^:]*:\(.*\)/\1/')
    if [ "$click_col" -ge "$ts" ] && [ "$click_col" -le "$te" ]; then
      case "$tid" in
        prev)
          if [ "$CUR_SEC" -gt 1 ]; then
            CUR_SEC=$((CUR_SEC - 1))
            SCROLL_OFF=0
          fi
          ;;
        next)
          if [ "$CUR_SEC" -lt "$NUM_SECTIONS" ]; then
            CUR_SEC=$((CUR_SEC + 1))
            if [ "$CUR_SEC" -gt "$MAX_VISITED" ]; then
              MAX_VISITED="$CUR_SEC"
            fi
            SCROLL_OFF=0
          fi
          ;;
        *)
          CUR_SEC="$tid"
          if [ "$CUR_SEC" -gt "$MAX_VISITED" ]; then
            MAX_VISITED="$CUR_SEC"
          fi
          SCROLL_OFF=0
          ;;
      esac
      return 0
    fi
  done
  return 1
}

draw_screen() {
  local cur="$1"
  local max_vis="$2"
  local offset="$3"

  local cols="${COLUMNS:-80}"
  local rows="${LINES:-24}"
  if [ "$cols" -lt 40 ]; then cols=40; fi
  if [ "$rows" -lt 10 ]; then rows=10; fi

  local body_h=$((rows - 6))
  render_section "$cur" "$cols"
  local f="$CACHE_DIR/sec_${cur}_${cols}.txt"
  local total_lines
  total_lines=$(sed -n '$=' "$f")
  total_lines="${total_lines:-0}"

  local max_offset=0
  if [ "$total_lines" -gt "$body_h" ]; then
    max_offset=$((total_lines - body_h))
  fi
  if [ "$offset" -gt "$max_offset" ]; then
    offset="$max_offset"
  fi
  if [ "$offset" -lt 0 ]; then
    offset=0
  fi

  set_sec_name "$cur"
  local sec_name="$SEC_NAME"

  local start_line=$((offset + 1))
  local end_line=$((offset + body_h))
  if [ "$end_line" -gt "$total_lines" ]; then
    end_line="$total_lines"
  fi

  # Clear screen first
  printf "\e[2J"

  # Row 1: Title bar
  local left_txt=" ELIOT STOCKER | CV v${CV_VER}"
  local right_txt="Tour ${cur}/${NUM_SECTIONS}: ${sec_name} "
  local left_len=${#left_txt}
  local right_len=${#right_txt}
  local html_lbl=" o:↗ Web CV "
  if [ "$cols" -lt 86 ]; then
    html_lbl=" o:↗ HTML "
  fi
  local html_len=${#html_lbl}
  local pad=$((cols - 1 - left_len - 2 - html_len - right_len))
  if [ "$pad" -ge 1 ]; then
    HTML_BTN_S=$((left_len + 3))
    HTML_BTN_E=$((HTML_BTN_S + html_len - 1))
    repeat_char " " "$pad"
    printf "\e[1;1H\e[1;38;2;0;192;255m ELIOT STOCKER\e[0m\e[2m | CV v%s\e[0m  \e[1;48;2;0;192;255;38;2;23;25;27m%s\e[0m%s\e[1;38;2;255;25;85m%s\e[0m" "$CV_VER" "$html_lbl" "$REP_OUT" "$right_txt"
  else
    HTML_BTN_S=0
    HTML_BTN_E=0
    pad=$((cols - 1 - left_len - right_len))
    if [ "$pad" -lt 1 ]; then pad=1; fi
    repeat_char " " "$pad"
    printf "\e[1;1H\e[1;38;2;0;192;255m ELIOT STOCKER\e[0m\e[2m | CV v%s\e[0m%s\e[1;38;2;255;25;85m%s\e[0m" "$CV_VER" "$REP_OUT" "$right_txt"
  fi

  # Row 2: Tabs
  render_tabs "$cur" "$max_vis" "$((cols - 1))"

  # Row 3: Top divider (trailing newline lands cursor at row 4, col 1)
  repeat_char "━" "$((cols - 1))"
  printf "\e[3;1H\e[38;2;60;70;85m%s\e[0m" "$REP_OUT"

  # Body: rows 4 .. (rows - 3)
  if [ "$total_lines" -gt 0 ]; then
    sed -n "${start_line},${end_line}p" "$f"
  fi

  # Right-edge scroll handle when content is scrollable
  if [ "$total_lines" -gt "$body_h" ] && [ "$max_offset" -gt 0 ]; then
    local thumb_h_raw=$((body_h * body_h / total_lines))
    local thumb_h
    thumb_h=$(printf "%s" "$thumb_h_raw" | sed 's/\..*//')
    local max_thumb=8
    local third_raw=$((body_h / 3))
    local third_h
    third_h=$(printf "%s" "$third_raw" | sed 's/\..*//')
    if [ "$third_h" -lt "$max_thumb" ]; then max_thumb="$third_h"; fi
    if [ "$max_thumb" -lt 2 ]; then max_thumb=2; fi
    if [ "$thumb_h" -gt "$max_thumb" ]; then thumb_h="$max_thumb"; fi
    if [ "$thumb_h" -lt 2 ]; then thumb_h=2; fi
    if [ "$thumb_h" -ge "$body_h" ]; then thumb_h=$((body_h - 1)); fi
    local track_span=$((body_h - thumb_h))
    local thumb_pos_raw=$((offset * track_span / max_offset))
    local thumb_pos
    thumb_pos=$(printf "%s" "$thumb_pos_raw" | sed 's/\..*//')
    local sb_i=$thumb_pos
    local sb_end=$((thumb_pos + thumb_h))
    while [ "$sb_i" -lt "$sb_end" ]; do
      local sb_row=$((4 + sb_i))
      printf "\e[%s;%sH\e[38;2;0;192;255m┃\e[0m" "$sb_row" "$cols"
      sb_i=$((sb_i + 1))
    done
  fi

  # Bottom divider at row (rows - 2)
  local end_pos="$end_line"
  if [ "$end_pos" -gt "$total_lines" ]; then
    end_pos="$total_lines"
  fi
  local scroll_info=""
  if [ -n "$STATUS_MSG" ]; then
    scroll_info=" [${STATUS_MSG}] "
  elif [ "$total_lines" -le "$body_h" ]; then
    scroll_info=" [All ${total_lines} lines] "
  else
    local pct_raw=$((end_pos * 100 / total_lines))
    local pct
    pct=$(printf "%s" "$pct_raw" | sed 's/\..*//')
    local up_ind=""
    local dn_ind=""
    if [ "$offset" -gt 0 ]; then up_ind="^ "; fi
    if [ "$end_pos" -lt "$total_lines" ]; then dn_ind=" v"; fi
    scroll_info=" [${up_ind}${start_line}-${end_pos}/${total_lines} (${pct}%)${dn_ind}] "
  fi

  local si_len=${#scroll_info}
  local b_pad=$((cols - 1 - si_len))
  if [ "$b_pad" -lt 0 ]; then b_pad=0; fi
  repeat_char "━" "$b_pad"
  printf "\e[%s;1H\e[38;2;60;70;85m%s\e[0m\e[38;2;0;192;255m%s\e[0m" "$((rows - 2))" "$REP_OUT" "$scroll_info"

  # Footer controls at row (rows - 1) with prominent PDF pill on the left
  local next_lbl="Next"
  if [ "$cur" -eq "$NUM_SECTIONS" ]; then
    next_lbl="Finish"
  fi
  local pdf_lbl=" d:↓ PDF "
  if [ "$cols" -ge 86 ]; then
    pdf_lbl=" d:↓ Download PDF "
  fi
  local pdf_len=${#pdf_lbl}
  PDF_BTN_S=2
  PDF_BTN_E=$((1 + pdf_len))

  if [ "$cols" -ge 78 ]; then
    local next_txt="Enter ${next_lbl}"
    local next_len=${#next_txt}
    local mid1="  ←/→ Tab  ↑/↓ Scroll  "
    local mid1_len=${#mid1}
    local page_txt="Space/u Page"
    local page_len=${#page_txt}
    local mid2="  1-9 Jump  "
    local mid2_len=${#mid2}
    local quit_txt="q Quit"
    local quit_len=${#quit_txt}
    NEXT_BTN_S=$((PDF_BTN_E + 3))
    NEXT_BTN_E=$((NEXT_BTN_S + next_len - 1))
    PAGE_BTN_S=$((NEXT_BTN_E + 1 + mid1_len))
    PAGE_BTN_E=$((PAGE_BTN_S + page_len - 1))
    QUIT_BTN_S=$((PAGE_BTN_E + 1 + mid2_len))
    QUIT_BTN_E=$((QUIT_BTN_S + quit_len - 1))
    printf "\e[%s;1H\e[K \e[1;48;2;255;25;85;38;2;255;255;255m%s\e[0m  \e[1;38;2;0;192;255mEnter\e[0m %s  \e[1;38;2;0;192;255m←/→\e[0m Tab  \e[1;38;2;0;192;255m↑/↓\e[0m Scroll  \e[1;38;2;0;192;255mSpace/u\e[0m Page  \e[1;38;2;0;192;255m1-9\e[0m Jump  \e[1;38;2;255;25;85mq\e[0m Quit" "$((rows - 1))" "$pdf_lbl" "$next_lbl"
  elif [ "$cols" -ge 64 ]; then
    local next_txt="Enter ${next_lbl}"
    local next_len=${#next_txt}
    local mid_64="  ←/→ Tab  ↑/↓ Scroll  1-9 Jump  "
    local mid_64_len=${#mid_64}
    local quit_txt="q Quit"
    local quit_len=${#quit_txt}
    NEXT_BTN_S=$((PDF_BTN_E + 3))
    NEXT_BTN_E=$((NEXT_BTN_S + next_len - 1))
    PAGE_BTN_S=0
    PAGE_BTN_E=0
    QUIT_BTN_S=$((NEXT_BTN_E + 1 + mid_64_len))
    QUIT_BTN_E=$((QUIT_BTN_S + quit_len - 1))
    printf "\e[%s;1H\e[K \e[1;48;2;255;25;85;38;2;255;255;255m%s\e[0m  \e[1;38;2;0;192;255mEnter\e[0m %s  \e[1;38;2;0;192;255m←/→\e[0m Tab  \e[1;38;2;0;192;255m↑/↓\e[0m Scroll  \e[1;38;2;0;192;255m1-9\e[0m Jump  \e[1;38;2;255;25;85mq\e[0m Quit" "$((rows - 1))" "$pdf_lbl" "$next_lbl"
  else
    local next_txt="Enter:${next_lbl}"
    local next_len=${#next_txt}
    local mid_sm=" ←/→:Tab ↑/↓:Scroll "
    local mid_sm_len=${#mid_sm}
    local quit_txt="q:Quit"
    local quit_len=${#quit_txt}
    NEXT_BTN_S=$((PDF_BTN_E + 2))
    NEXT_BTN_E=$((NEXT_BTN_S + next_len - 1))
    PAGE_BTN_S=0
    PAGE_BTN_E=0
    QUIT_BTN_S=$((NEXT_BTN_E + 1 + mid_sm_len))
    QUIT_BTN_E=$((QUIT_BTN_S + quit_len - 1))
    printf "\e[%s;1H\e[K \e[1;48;2;255;25;85;38;2;255;255;255m%s\e[0m \e[1;38;2;0;192;255mEnter\e[0m:%s \e[1;38;2;0;192;255m←/→\e[0m:Tab \e[1;38;2;0;192;255m↑/↓\e[0m:Scroll \e[1;38;2;255;25;85mq\e[0m:Quit" "$((rows - 1))" "$pdf_lbl" "$next_lbl"
  fi
}

# Enter alternate screen, hide cursor, enable SGR mouse tracking
printf "\e[?1049h\e[?25l\e[?1000h\e[?1006h"

CUR_SEC=1
MAX_VISITED=1
SCROLL_OFF=0

while true; do
  draw_screen "$CUR_SEC" "$MAX_VISITED" "$SCROLL_OFF"

  COLS_NOW="${COLUMNS:-80}"
  ROWS_NOW="${LINES:-24}"
  if [ "$COLS_NOW" -lt 40 ]; then COLS_NOW=40; fi
  if [ "$ROWS_NOW" -lt 10 ]; then ROWS_NOW=10; fi
  BODY_H=$((ROWS_NOW - 6))
  CUR_FILE="$CACHE_DIR/sec_${CUR_SEC}_${COLS_NOW}.txt"
  TOT_L=$(sed -n '$=' "$CUR_FILE")
  TOT_L="${TOT_L:-0}"
  MAX_OFF=0
  if [ "$TOT_L" -gt "$BODY_H" ]; then
    MAX_OFF=$((TOT_L - BODY_H))
  fi
  if [ "$SCROLL_OFF" -gt "$MAX_OFF" ]; then
    SCROLL_OFF="$MAX_OFF"
  fi

  readkey > "$CACHE_DIR/key"
  key=$(cat "$CACHE_DIR/key")
  STATUS_MSG=""

  case "$key" in
    Enter)
      if [ "$CUR_SEC" -lt "$NUM_SECTIONS" ]; then
        CUR_SEC=$((CUR_SEC + 1))
        if [ "$CUR_SEC" -gt "$MAX_VISITED" ]; then
          MAX_VISITED="$CUR_SEC"
        fi
        SCROLL_OFF=0
      else
        break
      fi
      ;;
    ArrowRight|n|l)
      if [ "$CUR_SEC" -lt "$NUM_SECTIONS" ]; then
        CUR_SEC=$((CUR_SEC + 1))
        if [ "$CUR_SEC" -gt "$MAX_VISITED" ]; then
          MAX_VISITED="$CUR_SEC"
        fi
        SCROLL_OFF=0
      fi
      ;;
    ArrowLeft|b|p|h)
      if [ "$CUR_SEC" -gt 1 ]; then
        CUR_SEC=$((CUR_SEC - 1))
        SCROLL_OFF=0
      fi
      ;;
    ArrowDown|j|s)
      if [ "$SCROLL_OFF" -lt "$MAX_OFF" ]; then
        SCROLL_OFF=$((SCROLL_OFF + 1))
      fi
      ;;
    ArrowUp|k|w)
      if [ "$SCROLL_OFF" -gt 0 ]; then
        SCROLL_OFF=$((SCROLL_OFF - 1))
      fi
      ;;
    PageDown|Space)
      SCROLL_OFF=$((SCROLL_OFF + BODY_H - 2))
      if [ "$SCROLL_OFF" -gt "$MAX_OFF" ]; then
        SCROLL_OFF="$MAX_OFF"
      fi
      ;;
    PageUp|u)
      SCROLL_OFF=$((SCROLL_OFF - BODY_H + 2))
      if [ "$SCROLL_OFF" -lt 0 ]; then
        SCROLL_OFF=0
      fi
      ;;
    Home|g)
      SCROLL_OFF=0
      ;;
    End|G)
      SCROLL_OFF="$MAX_OFF"
      ;;
    1|2|3|4|5|6|7|8|9)
      CUR_SEC="$key"
      if [ "$CUR_SEC" -gt "$MAX_VISITED" ]; then
        MAX_VISITED="$CUR_SEC"
      fi
      SCROLL_OFF=0
      ;;
    d|D)
      download /cv.pdf Eliot_Stocker_CV.pdf
      STATUS_MSG="Downloading CV PDF..."
      ;;
    o|O)
      download /cv.html
      STATUS_MSG="Opening HTML CV..."
      ;;
    MOUSE:64:*)
      SCROLL_OFF=$((SCROLL_OFF - 3))
      if [ "$SCROLL_OFF" -lt 0 ]; then
        SCROLL_OFF=0
      fi
      ;;
    MOUSE:65:*)
      SCROLL_OFF=$((SCROLL_OFF + 3))
      if [ "$SCROLL_OFF" -gt "$MAX_OFF" ]; then
        SCROLL_OFF="$MAX_OFF"
      fi
      ;;
    MOUSE:0:*)
      m_col=$(printf "%s" "$key" | sed 's/^MOUSE:[^:]*:\([^:]*\):.*/\1/')
      m_row=$(printf "%s" "$key" | sed 's/^MOUSE:[^:]*:[^:]*:\(.*\)/\1/')
      if [ "$m_row" -eq 1 ] && [ "$HTML_BTN_S" -gt 0 ] && [ "$m_col" -ge "$HTML_BTN_S" ] && [ "$m_col" -le "$HTML_BTN_E" ]; then
        download /cv.html
        STATUS_MSG="Opening HTML CV..."
      elif [ "$m_row" -eq 2 ]; then
        handle_tab_click "$m_col"
      elif [ "$m_row" -eq "$((ROWS_NOW - 1))" ]; then
        if [ "$m_col" -ge "$PDF_BTN_S" ] && [ "$m_col" -le "$PDF_BTN_E" ]; then
          download /cv.pdf Eliot_Stocker_CV.pdf
          STATUS_MSG="Downloading CV PDF..."
        elif [ "$NEXT_BTN_S" -gt 0 ] && [ "$m_col" -ge "$NEXT_BTN_S" ] && [ "$m_col" -le "$NEXT_BTN_E" ]; then
          if [ "$CUR_SEC" -lt "$NUM_SECTIONS" ]; then
            CUR_SEC=$((CUR_SEC + 1))
            if [ "$CUR_SEC" -gt "$MAX_VISITED" ]; then
              MAX_VISITED="$CUR_SEC"
            fi
            SCROLL_OFF=0
          else
            break
          fi
        elif [ "$PAGE_BTN_S" -gt 0 ] && [ "$m_col" -ge "$PAGE_BTN_S" ] && [ "$m_col" -le "$PAGE_BTN_E" ]; then
          if [ "$SCROLL_OFF" -ge "$MAX_OFF" ]; then
            SCROLL_OFF=0
          else
            SCROLL_OFF=$((SCROLL_OFF + BODY_H - 2))
            if [ "$SCROLL_OFF" -gt "$MAX_OFF" ]; then
              SCROLL_OFF="$MAX_OFF"
            fi
          fi
        elif [ "$QUIT_BTN_S" -gt 0 ] && [ "$m_col" -ge "$QUIT_BTN_S" ] && [ "$m_col" -le "$QUIT_BTN_E" ]; then
          break
        fi
      fi
      ;;
    P)
      rm -rf "$CACHE_DIR"
      printf "\e[?1000l\e[?1006l\e[?25h\e[?1049l"
      /projects
      exit 0
      ;;
    q|Q)
      break
      ;;
  esac
done

rm -rf "$CACHE_DIR"

# Disable mouse tracking, show cursor & exit alternate screen
printf "\e[?1000l\e[?1006l\e[?25h\e[?1049l"

echo " "
echo -e "\e[1;38;2;0;192;255mTip:\e[0m You can ask questions about my experience using in-browser AI \e[1;38;2;255;193;7m(Experimental)\e[0m:"
echo -e "     \e[1;38;2;255;25;85maskcv\e[0m                      start a chat about my experience"
echo -e "     \e[1;38;2;255;25;85maskcv \"your question\"\e[0m      ask one specific question"
echo " "