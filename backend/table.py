import argparse
import asyncio 

from .database import engine
from .models import Base


async def create_tables() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def drop_tables() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


async def recreate_tables() -> None:
    await drop_tables()
    await create_tables()


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Manage database tables")
    parser.add_argument(
        "action",
        nargs='?',
        choices=["create", "drop", "recreate"],
        default="create",
        help="Action to perform on the database tables (default: create)",
    )

    args = parser.parse_args(argv)

    try:
        if args.action == "create":
            asyncio.run(create_tables())
        elif args.action == "drop":
            asyncio.run(drop_tables())
        elif args.action == "recreate":
            asyncio.run(recreate_tables())

        return 0
    except Exception as exc:  # pragma: no cover - helpful runtime error
        print(f"Error while performing '{args.action}': {exc}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())