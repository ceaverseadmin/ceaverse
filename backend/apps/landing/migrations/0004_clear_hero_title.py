from django.db import migrations


def clear_hero_title(apps, schema_editor):
    Hero = apps.get_model("landing", "Hero")
    Hero.objects.filter(pk=1).update(title="")


class Migration(migrations.Migration):

    dependencies = [
        ("landing", "0003_seed_suborganizations"),
    ]

    operations = [
        migrations.RunPython(clear_hero_title, migrations.RunPython.noop),
    ]
