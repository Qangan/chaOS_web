# =============================================================================
# Variables

# =============================================================================
# Tasks

CC := gcc
LD := ld
OBJCOPY := objcopy
NASM := nasm
PYTHON := python3
QEMU := qemu-system-i386

CFLAGS := -std=c2x -g -m32 -O2 -Wimplicit-function-declaration -masm=intel -ffreestanding -no-pie -fno-pie -mno-sse -fno-stack-protector
LIBS := $(wildcard ./src/libs/*.c) 
KERNEL := $(wildcard ./src/*.c)

OBJLIBS := $(patsubst ./src/libs/%.c, .tmp/%.o, $(LIBS))
OBJKERNEL := $(patsubst ./src/%.c, .tmp/%.o, $(KERNEL))

ifdef ASSERT
    CFLAGS += -D DEBUG
endif

all: build

.tmp:
	mkdir -p .tmp

.tmp/%.o: ./src/libs/%.c | .tmp
	$(CC) $(CFLAGS) -Iinclude -c $< -o $@

.tmp/%.o: ./src/%.c | .tmp
	$(CC) $(CFLAGS) -Iinclude -c $< -o $@

boot.img: $(OBJLIBS) $(OBJKERNEL)
	$(NASM) -felf src/boot.asm -o .tmp/boot.o -dN=100000
	$(LD) -m elf_i386 .tmp/boot.o $(OBJKERNEL) $(OBJLIBS) -T link.ld -o .tmp/os.elf
	$(OBJCOPY) -I elf32-i386 -O binary .tmp/os.elf .tmp/os.bin
	$(PYTHON) scripts/check_payload.py .tmp/os.bin
	dd if=/dev/zero of=boot.img bs=1024 count=1440
	dd if=.tmp/os.bin of=boot.img conv=notrunc

debug.img: $(OBJLIBS) $(OBJKERNEL)
	$(NASM) -felf src/boot.asm -o .tmp/debug.o -dN=100000
	$(LD) -m elf_i386 .tmp/debug.o $(OBJKERNEL) $(OBJLIBS) -T debug.ld -o .tmp/debug.elf
	$(OBJCOPY) -I elf32-i386 -O binary .tmp/debug.elf .tmp/debug.bin
	$(PYTHON) scripts/check_payload.py .tmp/debug.bin
	dd if=/dev/zero of=debug.img bs=1024 count=1440
	dd if=.tmp/debug.bin of=debug.img conv=notrunc

build: boot.img

build-debug: debug.img

clean:
	rm -f *.img
	rm -rf .tmp
	mkdir .tmp

test: build
	$(PYTHON) scripts/check_image.py boot.img
	$(PYTHON) scripts/test_boot.py --qemu $(QEMU) boot.img

run: build
	$(QEMU) -cpu pentium2 -m 4m -drive file=boot.img,if=floppy,format=raw -boot a

debug: clean build-debug 
	$(QEMU) -D ./log.txt -no-reboot -cpu pentium2 -m 4g -drive file=debug.img,if=floppy,format=raw -boot a -s -S &
	gdb

.PHONY: all build clean test run debug
